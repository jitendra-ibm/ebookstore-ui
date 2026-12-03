import type { ApiErrorBody, FieldError } from '@/api/types';

/**
 * Error thrown by the HTTP client. `message` is always safe to show to a user:
 * it is a generic text chosen by status, never the raw server text or a stack trace.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: FieldError[];

  constructor(status: number, code: string, message: string, fieldErrors: FieldError[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

const GENERIC_MESSAGES: Record<number, string> = {
  400: 'The request was not valid.',
  401: 'Please log in to continue.',
  403: 'You do not have permission to do that.',
  404: 'We could not find what you were looking for.',
  409: 'That action is no longer available.',
  422: 'Please check the highlighted fields.',
  429: 'Too many requests. Please try again shortly.',
};

export function genericMessageFor(status: number): string {
  if (GENERIC_MESSAGES[status]) return GENERIC_MESSAGES[status];
  return status >= 500
    ? 'Something went wrong on our side. Please try again.'
    : 'Something went wrong. Please try again.';
}

function isFieldErrorList(value: unknown): value is FieldError[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as FieldError).field === 'string' &&
        typeof (item as FieldError).message === 'string',
    )
  );
}

/** Maps an HTTP error response to an ApiError, keeping only well-formed code and field errors. */
export function toApiError(status: number, body: unknown): ApiError {
  const candidate = (typeof body === 'object' && body !== null ? body : {}) as Partial<ApiErrorBody>;
  const code = typeof candidate.code === 'string' ? candidate.code : `HTTP_${status}`;
  const fieldErrors = isFieldErrorList(candidate.fieldErrors) ? candidate.fieldErrors : [];
  return new ApiError(status, code, genericMessageFor(status), fieldErrors);
}

export function networkError(): ApiError {
  return new ApiError(0, 'NETWORK_ERROR', 'We could not reach the server. Check your connection and try again.');
}

export function timeoutError(): ApiError {
  return new ApiError(0, 'TIMEOUT', 'The request took too long. Please try again.');
}
