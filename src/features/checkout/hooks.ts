import { useMutation } from '@tanstack/react-query';
import { checkoutApi } from '@/api/endpoints';
import type { Address, CheckoutSession } from '@/api/types';

/** Router state handed from /checkout to /checkout/payment. It holds no card data. */
export interface PaymentLocationState {
  session: CheckoutSession;
}

/** Starts a checkout session with a saved address id or a full address. The server locks the totals. */
export function useStartCheckout() {
  return useMutation({
    mutationFn: (request: { addressId: string } | { address: Address }) =>
      checkoutApi.startSession(request),
  });
}
