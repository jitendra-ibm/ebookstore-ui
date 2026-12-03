import type { CheckoutSession } from '@/api/types';
import type { PaymentLocationState } from '@/features/checkout/hooks';

/** Reads the checkout session that /checkout put in router state. Anything malformed counts as "no session". */
export function readCheckoutSession(state: unknown): CheckoutSession | null {
  const session = (state as Partial<PaymentLocationState> | null)?.session;
  if (
    typeof session?.sessionId !== 'string' ||
    typeof session.expiresAt !== 'string' ||
    typeof session.payable?.amount !== 'number' ||
    Number.isNaN(Date.parse(session.expiresAt))
  ) {
    return null;
  }
  return session;
}

export function isSessionExpired(session: CheckoutSession, now = Date.now()): boolean {
  return Date.parse(session.expiresAt) <= now;
}
