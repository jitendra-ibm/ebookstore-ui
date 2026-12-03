import { isApiError, type ApiError } from '@/api/ApiError';
import { addressApi, authApi, cartApi, catalogueApi, checkoutApi, meApi, ordersApi, paymentApi } from '@/api/endpoints';

const rejected = async (promise: Promise<unknown>) => (await promise.catch((e: unknown) => e)) as ApiError;

async function signIn() {
  await authApi.login({ email: 'asha@example.com', password: 'correct-horse' });
}

const ASHA = {
  firstName: 'Asha',
  lastName: 'Rao',
  line1: '12 Lake View Road',
  email: 'asha@example.com',
  city: 'Bengaluru',
  pin: '560038',
  state: 'Karnataka',
  country: 'India',
  phoneCountryCode: '+91',
  phone: '9876543210',
};

describe('auth', () => {
  it('is a guest until login, then returns the user, then a guest again after logout', async () => {
    expect((await rejected(authApi.me())).status).toBe(401);

    const { user } = await authApi.login({ email: 'asha.rao@example.com', password: 'correct-horse' });
    expect(user.email).toBe('asha.rao@example.com');
    expect((await authApi.me()).user.id).toBe(user.id);

    await authApi.logout();
    expect((await rejected(authApi.me())).status).toBe(401);
  });

  it('rejects bad credentials with a generic 401', async () => {
    const error = await rejected(authApi.login({ email: 'asha@example.com', password: 'short' }));
    expect(error.status).toBe(401);
    expect(error.message).toBe('Please log in to continue.');
  });

  it('validates registration and returns field errors', async () => {
    const error = await rejected(authApi.register({ name: '', email: 'nope', password: '123' }));
    expect(error.status).toBe(422);
    expect(error.fieldErrors.map((f) => f.field).sort()).toEqual(['email', 'name', 'password']);

    const ok = await authApi.register({ name: 'Asha Rao', email: 'asha@example.com', password: 'correct-horse' });
    expect(ok.user.name).toBe('Asha Rao');
  });
});

describe('catalogue', () => {
  it('lists the 19 categories shown in the slides', async () => {
    const { items } = await catalogueApi.categories();
    expect(items).toHaveLength(19);
    expect(items[0]).toMatchObject({ slug: 'romance', name: 'Romance' });
  });

  it('returns the three landing sections with the books from the slides', async () => {
    const sections = await catalogueApi.sections();
    expect(sections.recommended.map((b) => b.title)).toEqual(['The Art of Focus', 'The Art of Learning', 'The Path to Success']);
    expect(sections.bestsellers.map((b) => b.title)).toEqual(['The Midnight Hour', 'Beneath the Stars', 'The Final Frontier']);
    expect(sections.newLaunches.map((b) => b.title)).toEqual(['Joy of Minimalism', 'The Vanishing House', 'The Lost Kitten']);
  });

  it('prices books in paise with INR', async () => {
    const book = await catalogueApi.book('joy-of-minimalism');
    expect(book.price).toEqual({ amount: 14900, currency: 'INR' });
    expect(book.category.parent?.name).toBe('Non-Fiction');
    expect(book.publisher.name).toBe('ABC Publishers');
  });

  it('filters, searches and sorts books', async () => {
    const selfHelp = await catalogueApi.books({ category: 'self-help' });
    expect(selfHelp.items.map((b) => b.id).sort()).toEqual(['art-of-focus', 'art-of-learning', 'joy-of-minimalism', 'path-to-success']);

    const ebooks = await catalogueApi.books({ format: 'EBOOK' });
    expect(ebooks.items.map((b) => b.id)).toEqual(['vanishing-house']);

    const search = await catalogueApi.books({ q: 'kitten' });
    expect(search.items.map((b) => b.id)).toEqual(['lost-kitten']);

    const priced = await catalogueApi.books({ minPrice: 30000, maxPrice: 40000, sort: 'price-asc' });
    // ₹339 The Lost Kitten, ₹359 x2, ₹399 The Art of Focus.
    expect(priced.items.map((b) => b.price.amount)).toEqual([33900, 35900, 35900, 39900]);

    const byAuthor = await catalogueApi.books({ authorId: 'daniel-reed' });
    expect(byAuthor.totalItems).toBe(1);
  });

  it('paginates', async () => {
    const page = await catalogueApi.books({ pageSize: 4, page: 3 });
    expect(page).toMatchObject({ page: 3, pageSize: 4, totalItems: 9, totalPages: 3 });
    expect(page.items).toHaveLength(1);
  });

  it('exposes filter options and related books', async () => {
    const filters = await catalogueApi.filters();
    expect(filters.formats).toEqual(['PAPERBACK', 'HARDCOVER', 'EBOOK']);
    expect(filters.priceRange).toEqual({ min: 9900, max: 49900 });

    const related = await catalogueApi.related('joy-of-minimalism');
    expect(related.items).toHaveLength(3);
    expect(related.items.some((b) => b.id === 'joy-of-minimalism')).toBe(false);
  });

  it('returns 404 for unknown books and authors', async () => {
    expect((await rejected(catalogueApi.book('nope'))).status).toBe(404);
    expect((await rejected(catalogueApi.author('nope'))).status).toBe(404);
    expect((await catalogueApi.author('daniel-reed')).name).toBe('Daniel Reed');
  });

  it('lets a signed-in user add a review, validating rating and length', async () => {
    expect((await rejected(catalogueApi.addReview('joy-of-minimalism', { rating: 5, text: 'Great' }))).status).toBe(401);

    await signIn();
    const invalid = await rejected(catalogueApi.addReview('joy-of-minimalism', { rating: 9, text: 'x'.repeat(321) }));
    expect(invalid.fieldErrors.map((f) => f.field).sort()).toEqual(['rating', 'text']);

    const review = await catalogueApi.addReview('joy-of-minimalism', { rating: 4, text: 'Calming read.' });
    const list = await catalogueApi.reviews('joy-of-minimalism');
    expect(list.items[0]).toMatchObject({ id: review.id, rating: 4 });
    expect(list.items).toHaveLength(2);
  });
});

describe('wishlist, writers and recommendations', () => {
  it('requires login', async () => {
    expect((await rejected(meApi.wishlist())).status).toBe(401);
    expect((await rejected(meApi.writers())).status).toBe(401);
    expect((await rejected(meApi.recommendations())).status).toBe(401);
  });

  it('adds and removes wishlist items and followed writers', async () => {
    await signIn();
    await meApi.addToWishlist('lost-kitten');
    expect((await meApi.wishlist()).items.map((b) => b.id)).toEqual(['lost-kitten']);
    await meApi.removeFromWishlist('lost-kitten');
    expect((await meApi.wishlist()).items).toEqual([]);

    await meApi.followWriter('daniel-reed');
    expect((await meApi.writers()).items.map((a) => a.id)).toEqual(['daniel-reed']);
    await meApi.unfollowWriter('daniel-reed');
    expect((await meApi.writers()).items).toEqual([]);

    expect((await rejected(meApi.addToWishlist('nope'))).status).toBe(404);
  });
});

describe('cart', () => {
  it('requires login', async () => {
    expect((await rejected(cartApi.get())).status).toBe(401);
  });

  it('adds items, changes quantity and removes them, with server-computed totals', async () => {
    await signIn();
    expect((await cartApi.get()).itemCount).toBe(0);

    await cartApi.addItem('joy-of-minimalism');
    const cart = await cartApi.addItem('path-to-success');
    // ₹149 + ₹359 = ₹508; tax 12% = ₹60.96 -> ₹61 (rounded in paise); free delivery above the threshold.
    expect(cart.subtotal.amount).toBe(50800);
    expect(cart.tax.amount).toBe(6096);
    expect(cart.deliveryCharges.amount).toBe(0);
    expect(cart.total.amount).toBe(56896);
    expect(cart.itemCount).toBe(2);

    const doubled = await cartApi.setQuantity('joy-of-minimalism', 2);
    expect(doubled.items.find((l) => l.book.id === 'joy-of-minimalism')?.lineTotal.amount).toBe(29800);
    expect(doubled.itemCount).toBe(3);

    const removed = await cartApi.removeItem('joy-of-minimalism');
    expect(removed.items.map((l) => l.book.id)).toEqual(['path-to-success']);
  });

  it('validates quantity and unknown books', async () => {
    await signIn();
    expect((await rejected(cartApi.addItem('nope'))).status).toBe(404);
    expect((await rejected(cartApi.addItem('lost-kitten', 99))).status).toBe(422);
    expect((await rejected(cartApi.setQuantity('lost-kitten', 2))).status).toBe(404);
  });

  it('applies and removes a coupon, and rejects an invalid one with a field error', async () => {
    await signIn();
    await cartApi.addItem('beneath-the-stars');

    const bad = await rejected(cartApi.applyCoupon('NOPE'));
    expect(bad.status).toBe(422);
    expect(bad.fieldErrors[0].field).toBe('code');

    const withCoupon = await cartApi.applyCoupon('save100');
    expect(withCoupon.coupon).toEqual({ code: 'SAVE100', discount: { amount: 10000, currency: 'INR' } });
    expect(withCoupon.total.amount).toBe(withCoupon.subtotal.amount + withCoupon.tax.amount - 10000);

    expect((await cartApi.removeCoupon()).coupon).toBeUndefined();
  });

  it('redeems gift points within the balance', async () => {
    await signIn();
    await cartApi.addItem('beneath-the-stars');
    expect((await cartApi.giftPointsBalance()).balance).toBe(500);

    // 1 point = ₹1 = 100 paise.
    const cart = await cartApi.redeemGiftPoints(2);
    expect(cart.giftPointsDiscount?.amount).toBe(200);
    expect(cart.total.amount).toBe(cart.subtotal.amount + cart.tax.amount - 200);
    expect((await cartApi.giftPointsBalance()).balance).toBe(498);

    expect((await rejected(cartApi.redeemGiftPoints(9999))).status).toBe(422);
  });

  it('charges delivery below the free-delivery threshold', async () => {
    await signIn();
    const cart = await cartApi.addItem('vanishing-house'); // ₹99
    expect(cart.deliveryCharges.amount).toBe(4000);
  });
});

describe('addresses', () => {
  it('lists, creates, updates and deletes saved addresses with validation', async () => {
    await signIn();
    expect((await addressApi.list()).items).toHaveLength(1);

    const invalid = await rejected(addressApi.create({ ...ASHA, email: 'bad', city: '' }));
    expect(invalid.fieldErrors.map((f) => f.field).sort()).toEqual(['city', 'email']);

    const created = await addressApi.create(ASHA);
    expect(created.id).toBeTruthy();
    const updated = await addressApi.update(created.id as string, { ...ASHA, city: 'Mysuru' });
    expect(updated.city).toBe('Mysuru');
    await addressApi.remove(created.id as string);
    expect((await addressApi.list()).items).toHaveLength(1);
  });
});

describe('checkout, payment and orders', () => {
  async function checkoutWithTwoBooks() {
    await signIn();
    await cartApi.addItem('joy-of-minimalism');
    await cartApi.addItem('path-to-success');
    return checkoutApi.startSession({ addressId: 'addr-1' });
  }

  it('rejects checkout with an empty cart', async () => {
    await signIn();
    const error = await rejected(checkoutApi.startSession({ addressId: 'addr-1' }));
    expect(error.status).toBe(409);
  });

  it('validates a new address at checkout', async () => {
    await signIn();
    await cartApi.addItem('lost-kitten');
    const error = await rejected(checkoutApi.startSession({ address: { ...ASHA, pin: '' } }));
    expect(error.status).toBe(422);
    expect(error.fieldErrors.map((f) => f.field)).toEqual(['pin']);
  });

  it('pays, creates an order with a 48 hour cancel window, empties the cart and flags Buy In Again', async () => {
    const session = await checkoutWithTwoBooks();
    expect(session.payable.amount).toBe(56896);

    const result = await paymentApi.pay({ sessionId: session.sessionId, method: 'CARD', paymentToken: 'tok_ok' });
    expect(result.status).toBe('PLACED');

    expect((await cartApi.get()).itemCount).toBe(0);

    const order = await ordersApi.get(result.orderId);
    expect(order.items.map((l) => l.book.id)).toEqual(['joy-of-minimalism', 'path-to-success']);
    expect(order.totals.total.amount).toBe(56896);
    expect(Date.parse(order.cancellableUntil) - Date.parse(order.placedAt)).toBe(48 * 60 * 60 * 1000);

    const page = await ordersApi.list();
    expect(page.items[0]).toMatchObject({ id: result.orderId, itemCount: 2, status: 'PLACED' });

    expect((await catalogueApi.book('joy-of-minimalism')).previouslyPurchased).toBe(true);
    expect((await catalogueApi.book('lost-kitten')).previouslyPurchased).toBeUndefined();
  });

  it('declines a payment without creating an order', async () => {
    const session = await checkoutWithTwoBooks();
    const error = await rejected(paymentApi.pay({ sessionId: session.sessionId, method: 'CARD', paymentToken: 'tok_declined' }));
    expect(error.status).toBe(402);
    expect((await ordersApi.list()).totalItems).toBe(0);
    expect((await cartApi.get()).itemCount).toBe(2);
  });

  it('rejects an unknown or reused checkout session', async () => {
    const session = await checkoutWithTwoBooks();
    await paymentApi.pay({ sessionId: session.sessionId, method: 'UPI', paymentToken: 'tok_ok' });
    expect((await rejected(paymentApi.pay({ sessionId: session.sessionId, method: 'UPI', paymentToken: 'tok_ok' }))).status).toBe(409);
    expect((await rejected(paymentApi.pay({ sessionId: 'nope', method: 'UPI', paymentToken: 'tok_ok' }))).status).toBe(409);
  });

  it('cancels a placed order inside the window and refuses a second cancel or return', async () => {
    const session = await checkoutWithTwoBooks();
    const { orderId } = await paymentApi.pay({ sessionId: session.sessionId, method: 'WALLET', paymentToken: 'tok_ok' });

    const cancelled = await ordersApi.cancel(orderId);
    expect(cancelled.status).toBe('CANCELLED');
    expect((await rejected(ordersApi.cancel(orderId))).status).toBe(409);
    expect((await rejected(ordersApi.return(orderId, 'Changed my mind'))).status).toBe(409);
    expect((await rejected(ordersApi.return(orderId, ' '))).status).toBe(422);
  });

  it('refuses to cancel after the 48 hour window', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const session = await checkoutWithTwoBooks();
      const { orderId } = await paymentApi.pay({ sessionId: session.sessionId, method: 'CARD', paymentToken: 'tok_ok' });

      vi.setSystemTime(Date.now() + 49 * 60 * 60 * 1000);
      const error = await rejected(ordersApi.cancel(orderId));
      expect(error.status).toBe(409);
      expect(isApiError(error)).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('returns 404 for an unknown order', async () => {
    await signIn();
    expect((await rejected(ordersApi.get('nope'))).status).toBe(404);
  });
});
