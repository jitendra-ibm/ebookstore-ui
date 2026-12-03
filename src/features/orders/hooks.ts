import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ordersApi, paymentApi } from '@/api/endpoints';
import { queryKeys } from '@/api/queryKeys';
import type { PaymentRequest } from '@/api/types';

/**
 * Pays with a gateway token. The variables are exactly `PaymentRequest` (session id, method, token):
 * TanStack Query keeps mutation variables in its cache, so raw card details must never be passed here.
 * The payment dialog shows its own failure message, so the global error toast is skipped (`meta.handledLocally`).
 */
export function usePay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: PaymentRequest) => paymentApi.pay(request),
    meta: { handledLocally: true },
    onSuccess: () => {
      // The server empties the cart, resets the coupon, spends the gift points and creates an order.
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      void queryClient.invalidateQueries({ queryKey: queryKeys.giftPoints });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.recommendations });
    },
  });
}

export function useOrders(page = 1) {
  return useQuery({
    queryKey: queryKeys.orders.list(page),
    queryFn: ({ signal }) => ordersApi.list(page, 10, signal),
    placeholderData: keepPreviousData,
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: queryKeys.orders.detail(id),
    queryFn: ({ signal }) => ordersApi.get(id, signal),
  });
}

export function useCancelOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => ordersApi.cancel(id),
    meta: { handledLocally: true }, // the cancel dialog/alert shows its own message
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.orders.detail(order.id), order);
      void queryClient.invalidateQueries({ queryKey: ['orders', 'list'] });
    },
  });
}

export function useReturnOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => ordersApi.return(id, reason),
    meta: { handledLocally: true }, // the return dialog shows its own message
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.orders.detail(order.id), order);
      void queryClient.invalidateQueries({ queryKey: ['orders', 'list'] });
    },
  });
}
