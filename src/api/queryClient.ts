import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { isApiError } from '@/api/ApiError';

type ErrorReporter = (message: string) => void;

let reportError: ErrorReporter | null = null;

/** Registered by the snackbar provider (ST-4+). Until then errors are not surfaced globally. */
export function setGlobalErrorReporter(reporter: ErrorReporter | null): void {
  reportError = reporter;
}

function notify(error: unknown): void {
  // 401 is handled by the http client's global handler; field errors belong to the form.
  if (!isApiError(error) || error.status === 401 || error.fieldErrors.length > 0) return;
  reportError?.(error.message);
}

function shouldRetry(failureCount: number, error: unknown): boolean {
  // Retrying a 4xx never helps and delays the error. Retry transient failures once.
  if (isApiError(error) && error.status >= 400 && error.status < 500) return false;
  return failureCount < 1;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      // Only background-refetch failures of data already on screen are reported here;
      // first-load failures are rendered by the page's own error state.
      onError: (error, query) => {
        if (query.state.data !== undefined) notify(error);
      },
    }),
    mutationCache: new MutationCache({
      // A mutation that shows its own failure message sets `meta: { handledLocally: true }`.
      onError: (error, _variables, _onMutateResult, mutation) => {
        if (!mutation.meta?.handledLocally) notify(error);
      },
    }),
    defaultOptions: {
      queries: { staleTime: 30_000, retry: shouldRetry, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });
}
