/** Money is an integer amount in paise (1/100 INR) to avoid floating-point errors. */
export interface Money {
  amount: number;
  currency: 'INR';
}

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface FieldError {
  field: string;
  message: string;
}

/** Uniform error body returned by the API. */
export interface ApiErrorBody {
  code: string;
  message: string;
  fieldErrors?: FieldError[];
}
