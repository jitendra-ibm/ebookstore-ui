import type { Order, OrderStatus } from '@/api/types';

const HOUR_MS = 60 * 60 * 1000;

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PLACED: 'Placed',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  RETURNED: 'Returned',
};

/** The customer may cancel while the order is still PLACED and the 48-hour window is open. The server decides in the end. */
export function canCancel(order: Pick<Order, 'status' | 'cancellableUntil'>, now: number): boolean {
  return order.status === 'PLACED' && Date.parse(order.cancellableUntil) > now;
}

/** Only a delivered order can be returned. */
export function canReturn(order: Pick<Order, 'status'>): boolean {
  return order.status === 'DELIVERED';
}

/** Whole hours left in the cancellation window (rounded up, never negative). */
export function hoursLeftToCancel(cancellableUntil: string, now: number): number {
  const remaining = Date.parse(cancellableUntil) - now;
  return Number.isNaN(remaining) ? 0 : Math.max(0, Math.ceil(remaining / HOUR_MS));
}
