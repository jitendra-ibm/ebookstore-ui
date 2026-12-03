import { http } from '@/api/httpClient';
import type {
  Address,
  CheckoutSession,
  Order,
  OrderSummary,
  Page,
  PaymentRequest,
  PaymentResult,
} from '@/api/types';

export const checkoutApi = {
  /** Starts checkout with a saved address id or a full address. Locks price and totals. */
  startSession: (address: { addressId: string } | { address: Address }) =>
    http.post<CheckoutSession>('/checkout/sessions', address),
};

export const paymentApi = {
  pay: (body: PaymentRequest) => http.post<PaymentResult>('/payments', body),
};

export const ordersApi = {
  list: (page = 1, pageSize = 10, signal?: AbortSignal) =>
    http.get<Page<OrderSummary>>('/orders', { query: { page, pageSize }, signal }),
  get: (id: string, signal?: AbortSignal) =>
    http.get<Order>(`/orders/${encodeURIComponent(id)}`, { signal }),
  cancel: (id: string) => http.post<Order>(`/orders/${encodeURIComponent(id)}/cancel`),
  return: (id: string, reason: string) =>
    http.post<Order>(`/orders/${encodeURIComponent(id)}/return`, { reason }),
};
