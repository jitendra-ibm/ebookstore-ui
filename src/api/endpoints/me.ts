import { http } from '@/api/httpClient';
import type { AuthorDetail, BookSummary } from '@/api/types';

export const meApi = {
  recommendations: (signal?: AbortSignal) =>
    http.get<{ items: BookSummary[] }>('/me/recommendations', { signal }),

  wishlist: (signal?: AbortSignal) => http.get<{ items: BookSummary[] }>('/me/wishlist', { signal }),
  addToWishlist: (bookId: string) => http.put<void>(`/me/wishlist/${encodeURIComponent(bookId)}`),
  removeFromWishlist: (bookId: string) =>
    http.delete<void>(`/me/wishlist/${encodeURIComponent(bookId)}`),

  writers: (signal?: AbortSignal) => http.get<{ items: AuthorDetail[] }>('/me/writers', { signal }),
  followWriter: (authorId: string) => http.put<void>(`/me/writers/${encodeURIComponent(authorId)}`),
  unfollowWriter: (authorId: string) =>
    http.delete<void>(`/me/writers/${encodeURIComponent(authorId)}`),
};
