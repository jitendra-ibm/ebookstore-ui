import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { ReviewForm } from '@/features/book-detail/ReviewForm';
import { ReviewList } from '@/features/book-detail/ReviewList';

/** Reviews (slide 05): the form on the left, existing reviews on the right (stacked on mobile). */
export function ReviewsSection({ bookId }: { bookId: string }) {
  return (
    <Box component="section" aria-labelledby="reviews-heading" sx={{ mt: 4 }}>
      <Typography id="reviews-heading" component="h2" variant="h6" sx={{ mb: 2 }}>
        Reviews
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gap: 4,
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) minmax(0, 1fr)' },
        }}
      >
        <ReviewForm bookId={bookId} />
        <ReviewList bookId={bookId} />
      </Box>
    </Box>
  );
}
