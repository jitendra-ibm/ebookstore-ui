import Chip from '@mui/material/Chip';
import type { OrderStatus } from '@/api/types';
import { ORDER_STATUS_LABELS } from '@/features/orders/orderRules';

const COLORS: Record<OrderStatus, 'info' | 'success' | 'default' | 'warning'> = {
  PLACED: 'info',
  SHIPPED: 'info',
  DELIVERED: 'success',
  CANCELLED: 'default',
  RETURNED: 'warning',
};

/** Status as text plus colour, so the meaning never depends on colour alone. */
export function OrderStatusChip({ status }: { status: OrderStatus }) {
  return (
    <Chip
      size="small"
      variant="outlined"
      color={COLORS[status]}
      label={ORDER_STATUS_LABELS[status]}
    />
  );
}
