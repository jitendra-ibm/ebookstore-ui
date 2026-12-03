import type { Money, Page } from '@/api/types/common';

export type Format = 'PAPERBACK' | 'HARDCOVER' | 'EBOOK';

export interface Category {
  id: string;
  slug: string;
  name: string;
}

export interface GenreRef {
  id: string;
  name: string;
}

export interface AuthorRef {
  id: string;
  name: string;
}

export interface BookSummary {
  id: string;
  title: string;
  coverUrl: string;
  authors: AuthorRef[];
  shortDescription: string;
  format: Format;
  genres: GenreRef[];
  price: Money;
  /** ISO-8601 date (YYYY-MM-DD). */
  estimatedDeliveryDate: string;
  rating?: { average: number; count: number };
  /** True when the signed-in user has bought this book before ("Buy In Again"). */
  previouslyPurchased?: boolean;
}

export interface BookDetail extends BookSummary {
  backCoverUrl?: string;
  description: string;
  publisher: { id: string; name: string };
  language: string;
  soldCount: number;
  category: { id: string; slug: string; name: string; parent?: { slug: string; name: string } };
}

export interface BookSections {
  recommended: BookSummary[];
  bestsellers: BookSummary[];
  newLaunches: BookSummary[];
}

export interface SortOption {
  id: string;
  label: string;
}

export interface BookFilterOptions {
  languages: string[];
  formats: Format[];
  /** Bounds in paise. */
  priceRange: { min: number; max: number };
  sorts: SortOption[];
}

export interface BookQuery {
  category?: string;
  q?: string;
  language?: string;
  format?: Format;
  /** Paise. */
  minPrice?: number;
  maxPrice?: number;
  publisherId?: string;
  authorId?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}

export interface Review {
  id: string;
  userName: string;
  rating: number;
  text: string;
  createdAt: string;
}

export interface NewReview {
  /** 1..5 */
  rating: number;
  /** 1..320 characters. */
  text: string;
}

export interface AuthorDetail {
  id: string;
  name: string;
  bio: string;
  photoUrl: string;
  bookCount: number;
}

export type BookPage = Page<BookSummary>;
