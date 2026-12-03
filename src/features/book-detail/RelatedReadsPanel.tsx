import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import { isApiError } from '@/api/ApiError';
import { BookCardCompact } from '@/components/books/BookCardCompact';
import { ErrorState } from '@/components/common/ErrorState';
import { useRelatedBooks } from '@/features/book-detail/hooks';

/** "Related Reads" (slide 05): a side column on desktop, below the content on mobile. Hides itself when empty. */
export function RelatedReadsPanel({ bookId }: { bookId: string }) {
  const related = useRelatedBooks(bookId);

  if (!related.isPending && !related.isError && related.data.length === 0) return null;

  return (
    <Box component="aside" aria-labelledby="related-reads">
      <Typography id="related-reads" component="h2" variant="h6" sx={{ mb: 2 }}>
        Related Reads
      </Typography>
      {related.isError ? (
        <ErrorState
          message={isApiError(related.error) ? related.error.message : undefined}
          onRetry={() => void related.refetch()}
        />
      ) : (
        <Box
          component="ul"
          aria-busy={related.isPending}
          sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 3 }}
        >
          {related.isPending
            ? Array.from({ length: 3 }, (_, index) => (
                <li key={index} aria-hidden>
                  <Skeleton variant="rounded" height={108} />
                </li>
              ))
            : related.data.map((book) => (
                <li key={book.id}>
                  <BookCardCompact book={book} />
                </li>
              ))}
        </Box>
      )}
    </Box>
  );
}
