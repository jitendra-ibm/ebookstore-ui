import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Pagination from '@mui/material/Pagination';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import { Link as RouterLink, useSearchParams } from 'react-router';
import type { OrderSummary } from '@/api/types';
import { AppBreadcrumbs } from '@/components/common/AppBreadcrumbs';
import { BookCover } from '@/components/common/BookCover';
import { EmptyState } from '@/components/common/EmptyState';
import { isApiError } from '@/api/ApiError';
import { ErrorState } from '@/components/common/ErrorState';
import { parsePage } from '@/features/catalogue/catalogueParams';
import { useOrders } from '@/features/orders/hooks';
import { OrderStatusChip } from '@/features/orders/OrderStatusChip';
import { formatDate, formatMoney } from '@/utils/format';

function OrderRow({ order }: { order: OrderSummary }) {
  const titleId = `order-${order.id}`;
  const placed = formatDate(order.placedAt);

  return (
    <Paper
      component="li"
      aria-labelledby={titleId}
      sx={{
        p: 2,
        display: 'flex',
        gap: 2,
        alignItems: 'center',
        flexWrap: 'wrap',
        listStyle: 'none',
      }}
    >
      <Box sx={{ display: 'flex', gap: 1 }}>
        {order.coverUrls.map((src, index) => (
          <BookCover key={`${src}-${index}`} src={src} title="Ordered book" width={44} decorative />
        ))}
      </Box>

      <Box sx={{ flexGrow: 1, minWidth: 180 }}>
        <Typography id={titleId} component="h2" variant="subtitle1" sx={{ fontWeight: 700 }}>
          Order {order.id}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {placed ? `Placed on ${placed}` : 'Placed'} · {order.itemCount}{' '}
          {order.itemCount === 1 ? 'item' : 'items'}
        </Typography>
        <Typography variant="body2">Total {formatMoney(order.total)}</Typography>
      </Box>

      <OrderStatusChip status={order.status} />
      <Button
        component={RouterLink}
        to={`/orders/${encodeURIComponent(order.id)}`}
        aria-label={`View order ${order.id}`}
      >
        View
      </Button>
    </Paper>
  );
}

/** "My Orders" (nav link). The layout is inferred: the slides show no order history screen. */
export function Component() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams);
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useOrders(page);

  return (
    <Box>
      <AppBreadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'My Orders' }]} />
      <Typography component="h1" variant="h5" sx={{ mb: 2 }}>
        My Orders
      </Typography>

      {isPending && (
        <Box aria-busy="true" sx={{ display: 'grid', gap: 2 }}>
          <Skeleton variant="rounded" height={88} />
          <Skeleton variant="rounded" height={88} />
        </Box>
      )}

      {isError && (
        <ErrorState
          message={isApiError(error) ? error.message : undefined}
          onRetry={() => void refetch()}
        />
      )}

      {data && data.items.length === 0 && (
        <EmptyState
          title="No orders yet"
          description="When you buy a book it will show up here."
          action={
            <Button component={RouterLink} to="/" variant="contained">
              Browse books
            </Button>
          }
        />
      )}

      {data && data.items.length > 0 && (
        <Box sx={{ opacity: isPlaceholderData ? 0.6 : 1 }}>
          <Box component="ul" aria-label="Orders" sx={{ m: 0, p: 0, display: 'grid', gap: 2 }}>
            {data.items.map((order) => (
              <OrderRow key={order.id} order={order} />
            ))}
          </Box>
          {data.totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
              <Pagination
                count={data.totalPages}
                page={data.page}
                color="primary"
                onChange={(_event, next) => setSearchParams(next > 1 ? { page: String(next) } : {})}
              />
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}
