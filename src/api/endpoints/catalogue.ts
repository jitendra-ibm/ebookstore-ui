import { http } from '@/api/httpClient';
import type {
  AuthorDetail,
  BookDetail,
  BookFilterOptions,
  BookPage,
  BookQuery,
  BookSections,
  BookSummary,
  Category,
  NewReview,
  Page,
  Review,
} from '@/api/types';

export const catalogueApi = {
  categories: (signal?: AbortSignal) =>
    http.get<{ items: Category[] }>('/categories', { signal }),

  books: (query: BookQuery, signal?: AbortSignal) =>
    http.get<BookPage>('/books', { query: { ...query }, signal }),

  sections: (signal?: AbortSignal) => http.get<BookSections>('/books/sections', { signal }),

  filters: (signal?: AbortSignal) => http.get<BookFilterOptions>('/books/filters', { signal }),

  book: (id: string, signal?: AbortSignal) =>
    http.get<BookDetail>(`/books/${encodeURIComponent(id)}`, { signal }),

  related: (id: string, signal?: AbortSignal) =>
    http.get<{ items: BookSummary[] }>(`/books/${encodeURIComponent(id)}/related`, { signal }),

  reviews: (id: string, page = 1, pageSize = 10, signal?: AbortSignal) =>
    http.get<Page<Review>>(`/books/${encodeURIComponent(id)}/reviews`, {
      query: { page, pageSize },
      signal,
    }),

  addReview: (id: string, body: NewReview) =>
    http.post<Review>(`/books/${encodeURIComponent(id)}/reviews`, body),

  author: (id: string, signal?: AbortSignal) =>
    http.get<AuthorDetail>(`/authors/${encodeURIComponent(id)}`, { signal }),
};
