import type { Address, BookSummary, Order, Review, User } from '@/api/types';
import { mockBooks, mockReviews } from '@/mocks/data';

export interface CheckoutSessionRecord {
  sessionId: string;
  address: Address;
  payablePaise: number;
  expiresAt: string;
}

export interface MockStore {
  user: User | null;
  /** bookId -> quantity */
  cart: Map<string, number>;
  couponCode: string | null;
  giftPointsRedeemed: number;
  giftPointsBalance: number;
  wishlist: Set<string>;
  writers: Set<string>;
  addresses: Address[];
  orders: Order[];
  reviews: Record<string, Review[]>;
  checkoutSessions: Map<string, CheckoutSessionRecord>;
  purchasedBookIds: Set<string>;
  sequence: number;
}

function createInitialStore(): MockStore {
  return {
    user: null,
    cart: new Map(),
    couponCode: null,
    giftPointsRedeemed: 0,
    giftPointsBalance: 500,
    wishlist: new Set(),
    writers: new Set(),
    addresses: [
      {
        id: 'addr-1',
        firstName: 'Asha',
        lastName: 'Rao',
        line1: '12 Lake View Road',
        line2: 'Indiranagar',
        email: 'asha@example.com',
        city: 'Bengaluru',
        pin: '560038',
        state: 'Karnataka',
        country: 'India',
        phoneCountryCode: '+91',
        phone: '9876543210',
      },
    ],
    orders: [],
    reviews: structuredClone(mockReviews),
    checkoutSessions: new Map(),
    purchasedBookIds: new Set(),
    sequence: 1,
  };
}

export const store: MockStore = createInitialStore();

/** Restores the pristine state. Used by tests between cases and by the dev "reset" flow. */
export function resetStore(): void {
  Object.assign(store, createInitialStore());
}

export function nextId(prefix: string): string {
  store.sequence += 1;
  return `${prefix}-${store.sequence}`;
}

export function findBook(id: string): BookSummary | undefined {
  return mockBooks.find((book) => book.id === id);
}
