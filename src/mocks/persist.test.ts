import { persistMockStore } from '@/mocks/persist';
import { resetStore, store } from '@/mocks/store';

const STORAGE_KEY = 'bookworm.mockStore.v1';

describe('mock store persistence (dev reload)', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    resetStore();
  });

  afterEach(() => {
    window.sessionStorage.clear();
    resetStore();
  });

  it('keeps sign-in, wishlist, writers, cart and orders across a reload', () => {
    persistMockStore();
    store.user = { id: 'user-1', name: 'Asha', email: 'asha@example.com' };
    store.wishlist.add('joy-of-minimalism');
    store.writers.add('daniel-reed');
    store.cart.set('art-of-focus', 2);
    store.purchasedBookIds.add('art-of-focus');
    store.orders.unshift({
      id: 'ord-2',
      placedAt: '2025-07-20T10:00:00.000Z',
      status: 'PLACED',
      items: [],
      totals: {
        subtotal: { amount: 100, currency: 'INR' },
        tax: { amount: 12, currency: 'INR' },
        deliveryCharges: { amount: 0, currency: 'INR' },
        total: { amount: 112, currency: 'INR' },
      },
      address: store.addresses[0],
      cancellableUntil: '2025-07-22T10:00:00.000Z',
    });

    window.dispatchEvent(new Event('pagehide')); // what the browser fires on a reload
    resetStore(); // a reload empties the in-memory store
    expect(store.wishlist.size).toBe(0);

    persistMockStore();

    expect(store.user?.email).toBe('asha@example.com');
    expect([...store.wishlist]).toEqual(['joy-of-minimalism']);
    expect([...store.writers]).toEqual(['daniel-reed']);
    expect(store.cart.get('art-of-focus')).toBe(2);
    expect(store.purchasedBookIds.has('art-of-focus')).toBe(true);
    expect(store.orders.map((order) => order.id)).toEqual(['ord-2']);
  });

  it('starts clean when nothing was saved or the saved data is unreadable', () => {
    window.sessionStorage.setItem(STORAGE_KEY, '{not json');
    persistMockStore();

    expect(store.user).toBeNull();
    expect(store.wishlist.size).toBe(0);
    expect(window.sessionStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('never saves card data or payment tokens', () => {
    persistMockStore();
    store.user = { id: 'user-1', name: 'Asha', email: 'asha@example.com' };
    window.dispatchEvent(new Event('pagehide'));

    const saved = window.sessionStorage.getItem(STORAGE_KEY) ?? '';
    expect(saved).not.toMatch(/password|cvv|paymentToken|cardNumber|tok_/i);
    expect(saved).not.toContain('checkoutSessions');
  });
});
