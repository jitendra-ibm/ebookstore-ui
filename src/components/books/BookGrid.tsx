import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import type { BookSummary } from '@/api/types';
import { BookCard } from '@/components/books/BookCard';
import { BookCardSkeleton } from '@/components/books/BookCardSkeleton';

interface BookGridProps {
  books: BookSummary[];
  /** Shows skeleton cards instead of books while data loads. */
  loading?: boolean;
  /** Number of skeleton cards while loading. */
  skeletonCount?: number;
  /** Optional per-book actions rendered under each card. */
  renderActions?: (book: BookSummary) => ReactNode;
  /** Names the list for assistive tech, e.g. "Bestsellers this Month". */
  label?: string;
}

/** Responsive grid of BookCards (1 column on phones, 2 on tablets, 3 on desktop, as on slide 04). */
export function BookGrid({ books, loading = false, skeletonCount = 3, renderActions, label }: BookGridProps) {
  return (
    <Box
      component="ul"
      aria-label={label}
      aria-busy={loading}
      sx={{
        listStyle: 'none',
        m: 0,
        p: 0,
        display: 'grid',
        gap: 3,
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' },
      }}
    >
      {loading
        ? Array.from({ length: skeletonCount }, (_, index) => (
            <li key={index}>
              <BookCardSkeleton />
            </li>
          ))
        : books.map((book) => (
            <li key={book.id}>
              <BookCard book={book} actions={renderActions?.(book)} />
            </li>
          ))}
    </Box>
  );
}
