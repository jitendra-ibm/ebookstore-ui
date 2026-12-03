import { useState } from 'react';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { Link as RouterLink, useParams } from 'react-router';
import { isApiError } from '@/api/ApiError';
import type { CartLine, Order } from '@/api/types';
import { AppBreadcrumbs } from '@/components/common/AppBreadcrumbs';
import { BookCover } from '@/components/common/BookCover';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageLoading } from '@/components/common/PageLoading';
import { BuyAgainButton } from '@/features/catalogue/BuyAgainButton';
import { useOrder } from '@/features/orders/hooks';
import { OrderActions } from '@/features/orders/OrderActions';
import { OrderStatusChip } from '@/features/orders/OrderStatusChip';
import { formatDate, formatMoney } from '@/utils/format';

function OrderLine({ line }: { line: CartLine }) {
  const { book } = line;
  return (
    <Box
      component="li"
      sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap', py: 1.5 }}
    >
      <BookCover src={book.coverUrl} title={book.title} width={56} decorative />
      <Box sx={{ flexGrow: 1, minWidth: 160 }}>
        <Typography
          component={RouterLink}
          to={`/books/${encodeURIComponent(book.id)}`}
          sx={{ fontWeight: 700, color: 'inherit' }}
        >
          {book.title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {book.authors.map((author) => author.name).join(', ')}
        </Typography>
        <Typography variant="body2">
          Qty {line.quantity} · {formatMoney(line.lineTotal)}
        </Typography>
      </Box>
      <BuyAgainButton book={book} />
    </Box>
  );
}

function TotalRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        fontWeight: strong ? 700 : undefined,
      }}
    >
      <Typography component="span" sx={{ fontWeight: 'inherit' }}>
        {label}
      </Typography>
      <Typography component="span" sx={{ fontWeight: 'inherit' }}>
        {value}
      </Typography>
    </Box>
  );
}

function OrderDetail({ order }: { order: Order }) {
  // One stable "now" per visit: the cancel window is checked against it (and the server re-checks on submit).
  const [now] = useState(() => Date.now());
  const placed = formatDate(order.placedAt);
  const { address } = order;

  return (
    <Box>
      <AppBreadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'My Orders', to: '/orders' },
          { label: `Order ${order.id}` },
        ]}
      />
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap', mb: 1 }}>
        <Typography component="h1" variant="h5">
          Order {order.id}
        </Typography>
        <OrderStatusChip status={order.status} />
      </Box>
      {placed && (
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Placed on {placed}
        </Typography>
      )}

      <Box sx={{ mb: 3 }}>
        <OrderActions order={order} now={now} />
      </Box>

      <Box
        sx={{
          display: 'grid',
          gap: 3,
          gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' },
          alignItems: 'start',
        }}
      >
        <Paper sx={{ p: 2 }}>
          <Typography component="h2" variant="h6">
            Items
          </Typography>
          <Box component="ul" aria-label="Ordered items" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {order.items.map((line) => (
              <OrderLine key={line.book.id} line={line} />
            ))}
          </Box>
        </Paper>

        <Box sx={{ display: 'grid', gap: 3 }}>
          <Paper sx={{ p: 2, display: 'grid', gap: 1 }}>
            <Typography component="h2" variant="h6">
              Order total
            </Typography>
            <TotalRow label="Subtotal" value={formatMoney(order.totals.subtotal)} />
            <TotalRow label="Tax" value={formatMoney(order.totals.tax)} />
            <TotalRow label="Delivery" value={formatMoney(order.totals.deliveryCharges)} />
            <Divider />
            <TotalRow label="Total" value={formatMoney(order.totals.total)} strong />
          </Paper>

          <Paper component="address" sx={{ p: 2, fontStyle: 'normal' }}>
            <Typography component="h2" variant="h6" sx={{ mb: 1 }}>
              Delivery address
            </Typography>
            <Typography>
              {address.firstName} {address.lastName}
            </Typography>
            <Typography>{address.line1}</Typography>
            {address.line2 && <Typography>{address.line2}</Typography>}
            <Typography>
              {address.city}, {address.state} {address.pin}
            </Typography>
            <Typography>{address.country}</Typography>
            <Typography color="text.secondary">
              {address.phoneCountryCode} {address.phone}
            </Typography>
          </Paper>
        </Box>
      </Box>
    </Box>
  );
}

/** Order detail with the cancel (48 h) and return actions. Layout inferred: no slide shows it. */
export function Component() {
  const { orderId = '' } = useParams();
  const order = useOrder(orderId);

  if (order.isPending) return <PageLoading />;

  if (order.isError) {
    if (isApiError(order.error) && order.error.status === 404) {
      return <EmptyState title="Order not found" description="We could not find this order." />;
    }
    return (
      <ErrorState
        message={isApiError(order.error) ? order.error.message : undefined}
        onRetry={() => void order.refetch()}
      />
    );
  }

  return <OrderDetail order={order.data} />;
}
