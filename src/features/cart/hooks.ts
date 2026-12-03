import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addressApi, cartApi } from '@/api/endpoints';
import { queryKeys } from '@/api/queryKeys';
import type { Cart } from '@/api/types';

export function useCartQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.cart,
    queryFn: ({ signal }) => cartApi.get(signal),
    enabled,
  });
}

/** Cart mutations return the full server-computed cart, which replaces the cached copy. */
function useCartMutation<TVariables>(mutationFn: (variables: TVariables) => Promise<Cart>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (cart) => queryClient.setQueryData(queryKeys.cart, cart),
  });
}

export const useAddToCart = () =>
  useCartMutation(({ bookId, quantity }: { bookId: string; quantity?: number }) =>
    cartApi.addItem(bookId, quantity),
  );

export const useSetCartQuantity = () =>
  useCartMutation(({ bookId, quantity }: { bookId: string; quantity: number }) =>
    cartApi.setQuantity(bookId, quantity),
  );

export const useRemoveCartItem = () =>
  useCartMutation((bookId: string) => cartApi.removeItem(bookId));
export const useApplyCoupon = () => useCartMutation((code: string) => cartApi.applyCoupon(code));
export const useRemoveCoupon = () => useCartMutation(() => cartApi.removeCoupon());
export const useRedeemGiftPoints = () =>
  useCartMutation((points: number) => cartApi.redeemGiftPoints(points));

export function useGiftPoints(enabled = true) {
  return useQuery({
    queryKey: queryKeys.giftPoints,
    queryFn: ({ signal }) => cartApi.giftPointsBalance(signal),
    enabled,
    select: (data) => data.balance,
  });
}

export function useAddresses(enabled = true) {
  return useQuery({
    queryKey: queryKeys.addresses,
    queryFn: ({ signal }) => addressApi.list(signal),
    enabled,
    select: (data) => data.items,
  });
}
