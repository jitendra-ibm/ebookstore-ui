import Box from '@mui/material/Box';
import Rating from '@mui/material/Rating';
import Typography from '@mui/material/Typography';

interface RatingStarsProps {
  /** Average rating, 0..5. */
  value: number;
  /** Number of ratings, shown beside the stars when given. */
  count?: number;
  size?: 'small' | 'medium';
}

/** Read-only star rating. One accessible label carries the exact value; the stars are decorative. */
export function RatingStars({ value, count, size = 'small' }: RatingStarsProps) {
  const safe = Number.isFinite(value) ? Math.min(5, Math.max(0, value)) : 0;
  const label =
    count === undefined
      ? `Rated ${safe.toFixed(1)} out of 5`
      : `Rated ${safe.toFixed(1)} out of 5 from ${count} ${count === 1 ? 'rating' : 'ratings'}`;

  return (
    <Box role="img" aria-label={label} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
      <Rating value={safe} precision={0.5} readOnly size={size} aria-hidden />
      <Typography component="span" variant="caption" color="text.secondary" aria-hidden>
        {safe.toFixed(1)}
        {count !== undefined && ` (${count})`}
      </Typography>
    </Box>
  );
}
