import { useId } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { BookSummary } from '@/api/types';
import { BookGrid } from '@/components/books/BookGrid';
import { ErrorState } from '@/components/common/ErrorState';
import { buyAgainAction } from '@/features/catalogue/buyAgainAction';

interface BookSectionProps {
  title: string;
  books: BookSummary[] | undefined;
  loading: boolean;
  /** User-safe message when the section failed to load. */
  errorMessage?: string;
  onRetry?: () => void;
}

/** A titled row of books on the landing page ("Recommended for You", ...). Hides itself when empty. */
export function BookSection({ title, books, loading, errorMessage, onRetry }: BookSectionProps) {
  const headingId = useId();

  if (!loading && !errorMessage && (!books || books.length === 0)) return null;

  return (
    <Box component="section" aria-labelledby={headingId} sx={{ mb: 4 }}>
      <Typography id={headingId} component="h2" variant="h6" sx={{ mb: 2 }}>
        {title}
      </Typography>
      {errorMessage ? (
        <ErrorState message={errorMessage} onRetry={onRetry} />
      ) : (
        <BookGrid books={books ?? []} loading={loading} label={title} renderActions={buyAgainAction} />
      )}
    </Box>
  );
}
