import type { Money } from '@/api/types/common';
import type { BookSummary } from '@/api/types/catalogue';

export interface Address {
  id?: string;
  firstName: string;
  lastName: string;
  line1: string;
  line2?: string;
  email: string;
  city: string;
  pin: string;
  state: string;
  country: string;
  phoneCountryCode: string;
  phone: string;
}

export interface CartLine {
  book: BookSummary;
  quantity: number;
  lineTotal: Money;
}

/** All amounts are server-computed. The UI renders them and never recalculates. */
export interface Cart {
  items: CartLine[];
  itemCount: number;
  subtotal: Money;
  tax: Money;
  deliveryCharges: Money;
  coupon?: { code: string; discount: Money };
  giftPointsDiscount?: Money;
  total: Money;
}

export interface CheckoutSession {
  sessionId: string;
  payable: Money;
  expiresAt: string;
}

export type PaymentMethod = 'CARD' | 'UPI' | 'WALLET';

/** Only a gateway token is ever sent. Raw card data never reaches our API. */
export interface PaymentRequest {
  sessionId: string;
  method: PaymentMethod;
  paymentToken: string;
}

export type OrderStatus = 'PLACED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'RETURNED';

export interface Order {
  id: string;
  placedAt: string;
  status: OrderStatus;
  items: CartLine[];
  totals: Pick<Cart, 'subtotal' | 'tax' | 'deliveryCharges' | 'total'>;
  address: Address;
  /** placedAt + 48 hours. The server enforces the cancellation window. */
  cancellableUntil: string;
}

export interface OrderSummary {
  id: string;
  placedAt: string;
  status: OrderStatus;
  itemCount: number;
  total: Money;
  cancellableUntil: string;
  /** Up to a few covers for the history list. */
  coverUrls: string[];
}

export interface PaymentResult {
  orderId: string;
  status: OrderStatus;
}
