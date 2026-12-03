import type { BookQuery } from '@/api/types';

/** Structured keys per feature, so mutations can invalidate precisely. */
export const queryKeys = {
  auth: { me: ['auth', 'me'] as const },
  categories: ['categories'] as const,
  books: {
    list: (query: BookQuery) => ['books', 'list', query] as const,
    sections: ['books', 'sections'] as const,
    filters: ['books', 'filters'] as const,
    detail: (id: string) => ['book', id] as const,
    related: (id: string) => ['book', id, 'related'] as const,
    reviews: (id: string, page: number) => ['book', id, 'reviews', page] as const,
  },
  author: (id: string) => ['author', id] as const,
  recommendations: ['me', 'recommendations'] as const,
  wishlist: ['me', 'wishlist'] as const,
  writers: ['me', 'writers'] as const,
  addresses: ['me', 'addresses'] as const,
  giftPoints: ['me', 'gift-points'] as const,
  cart: ['cart'] as const,
  orders: {
    list: (page: number) => ['orders', 'list', page] as const,
    detail: (id: string) => ['orders', id] as const,
  },
};
