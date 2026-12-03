import type { Order } from '@/api/types';
import { findBook, store, type MockStore } from '@/mocks/store';

// Dev-only: keeps the mock backend's state across a page reload (F5, a Vite full reload), so the wishlist,
// followed writers, orders and sign-in are still there. It lives in sessionStorage, so it ends with the tab.
// It holds mock data only. Passwords, card numbers, CVVs and payment tokens are never stored by the mock.
const STORAGE_KEY = 'bookworm.mockStore.v1';

type Persisted = Omit<
  MockStore,
  'cart' | 'wishlist' | 'writers' | 'purchasedBookIds' | 'checkoutSessions'
> & {
  cart: [string, number][];
  wishlist: string[];
  writers: string[];
  purchasedBookIds: string[];
};

// Checkout sessions are short-lived and are deliberately not saved: a reload restarts checkout.
function serialise(): Persisted {
  return {
    user: store.user,
    cart: [...store.cart],
    couponCode: store.couponCode,
    giftPointsRedeemed: store.giftPointsRedeemed,
    giftPointsBalance: store.giftPointsBalance,
    wishlist: [...store.wishlist],
    writers: [...store.writers],
    addresses: store.addresses,
    orders: store.orders,
    reviews: store.reviews,
    purchasedBookIds: [...store.purchasedBookIds],
    sequence: store.sequence,
  };
}

/** Order lines keep a snapshot of the book; refresh it so cover URLs always match the current build. */
function refreshBooks(orders: Order[]): Order[] {
  return orders.map((order) => ({
    ...order,
    items: order.items.map((line) => ({ ...line, book: findBook(line.book.id) ?? line.book })),
  }));
}

function restore(): void {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw) as Persisted;
    Object.assign(store, {
      ...saved,
      cart: new Map(saved.cart),
      wishlist: new Set(saved.wishlist),
      writers: new Set(saved.writers),
      purchasedBookIds: new Set(saved.purchasedBookIds),
      orders: refreshBooks(saved.orders),
    });
  } catch {
    // Unreadable or outdated data: start from the pristine mock state.
    window.sessionStorage.removeItem(STORAGE_KEY);
  }
}

function save(): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(serialise()));
  } catch {
    // Storage full or blocked: the mock simply will not survive a reload.
  }
}

/** Restores the saved mock state, then saves it whenever the page is hidden or unloaded. */
export function persistMockStore(): void {
  restore();
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') save();
  });
}
