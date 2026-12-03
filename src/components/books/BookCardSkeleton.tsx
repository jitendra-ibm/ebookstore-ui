import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';

/** Placeholder with the same footprint as BookCard, so the page does not jump when data arrives. */
export function BookCardSkeleton() {
  return (
    <Box aria-hidden sx={{ display: 'flex', gap: 2 }}>
      <Skeleton variant="rounded" width={110} height={165} sx={{ flexShrink: 0 }} />
      <Box sx={{ flexGrow: 1 }}>
        <Skeleton width="80%" />
        <Skeleton width="50%" />
        <Skeleton width="95%" />
        <Skeleton width="40%" />
        <Skeleton width="30%" />
      </Box>
    </Box>
  );
}
