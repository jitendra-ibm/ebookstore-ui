import { useState } from 'react';
import Box from '@mui/material/Box';
import Pagination from '@mui/material/Pagination';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import { isApiError } from '@/api/ApiError';
import { ErrorState } from '@/components/common/ErrorState';
import { RatingStars } from '@/components/common/RatingStars';
import { useReviews } from '@/features/book-detail/hooks';

function formatReviewDate(iso: string): string | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      });
}

/** Reviews of one book, newest first, with paging. Text is rendered as plain text only. */
export function ReviewList({ bookId }: { bookId: string }) {
  const [page, setPage] = useState(1);
  const reviews = useReviews(bookId, page);

  if (reviews.isError) {
    return (
      <ErrorState
        message={isApiError(reviews.error) ? reviews.error.message : undefined}
        onRetry={() => void reviews.refetch()}
      />
    );
  }

  if (reviews.isPending) {
    return (
      <Box aria-hidden>
        <Skeleton width="30%" />
        <Skeleton />
        <Skeleton width="60%" />
      </Box>
    );
  }

  const { items, totalPages } = reviews.data;

  if (items.length === 0) {
    return (
      <Typography color="text.secondary">
        No reviews yet. Be the first to review this book.
      </Typography>
    );
  }

  return (
    <Box>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 3 }}>
        {items.map((review) => {
          const date = formatReviewDate(review.createdAt);
          return (
            <li key={review.id}>
              <Typography variant="subtitle2" component="h3">
                {review.userName}
              </Typography>
              <Typography variant="body2" sx={{ my: 0.5, overflowWrap: 'anywhere' }}>
                {review.text}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <RatingStars value={review.rating} />
                {date && (
                  <Typography variant="caption" color="text.secondary">
                    <time dateTime={review.createdAt}>{date}</time>
                  </Typography>
                )}
              </Box>
            </li>
          );
        })}
      </Box>
      {totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
          <Pagination count={totalPages} page={page} onChange={(_event, next) => setPage(next)} />
        </Box>
      )}
    </Box>
  );
}
