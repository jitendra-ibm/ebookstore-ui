import type { PaymentMethod } from '@/api/types';

/**
 * What the customer typed for one payment method. It exists only for the duration of one submit:
 * it is never stored in React state, a query/mutation cache, router state, logs or the API request.
 */
export type PaymentInput =
  | { method: 'CARD'; number: string; name: string; cvv: string; expiry: string }
  | { method: 'UPI'; vpa: string }
  | { method: 'WALLET'; provider: string };

export interface TokenizedPayment {
  method: PaymentMethod;
  /** Opaque gateway token. This is the only payment value that is sent to our API. */
  paymentToken: string;
}

/**
 * The single place that talks to the payment gateway.
 *
 * Mock implementation (no gateway has been chosen, plan Section 9 question 4): it returns a random token and
 * ignores the details. In production replace the body with the gateway's hosted fields or tokenisation SDK,
 * so that card details travel from the browser to the gateway over TLS and never to our own API.
 */
export function tokenize(input: PaymentInput): Promise<TokenizedPayment> {
  return Promise.resolve({ method: input.method, paymentToken: `tok_${crypto.randomUUID()}` });
}
