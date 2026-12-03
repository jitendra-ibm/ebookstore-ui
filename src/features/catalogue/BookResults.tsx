import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Pagination from '@mui/material/Pagination';
import Typography from '@mui/material/Typography';
import { isApiError } from '@/api/ApiError';
import type { BookQuery } from '@/api/types';
import { BookGrid } from '@/components/books/BookGrid';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { buyAgainAction } from '@/features/catalogue/buyAgainAction';
import { PAGE_SIZE } from '@/features/catalogue/catalogueParams';
import { useBooks } from '@/features/catalogue/hooks';

interface BookResultsProps {
  /** Filters and scope for the API call; paging is added here. */
  query: BookQuery;
  page: number;
  onPageChange: (page: number) => void;
  /** Shown as "Clear filters" in the empty state when given. */
  onClear?: () => void;
  /** Names the result list for assistive tech. */
  label: string;
}

/** Paginated result grid with loading, empty and error states. */
export function BookResults({ query, page, onPageChange, onClear, label }: BookResultsProps) {
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useBooks({
    ...query,
    page,
    pageSize: PAGE_SIZE,
  });

  if (isError) {
    return <ErrorState message={isApiError(error) ? error.message : undefined} onRetry={() => void refetch()} />;
  }

  if (isPending) {
    return <BookGrid books={[]} loading skeletonCount={6} label={label} />;
  }

  if (data.items.length === 0) {
    return (
      <EmptyState
        title="No books found"
        description="Try a different search or change the filters."
        action={onClear && <Button onClick={onClear}>Clear filters</Button>}
      />
    );
  }

  return (
    <Box sx={{ opacity: isPlaceholderData ? 0.6 : 1, transition: 'opacity 150ms' }}>
      <Typography role="status" variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {data.totalItems} {data.totalItems === 1 ? 'book' : 'books'} found
      </Typography>
      <BookGrid books={data.items} label={label} renderActions={buyAgainAction} />
      {data.totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <Pagination
            count={data.totalPages}
            page={data.page}
            onChange={(_event, next) => onPageChange(next)}
            color="primary"
          />
        </Box>
      )}
    </Box>
  );
}
