import { HttpResponse, http as rest } from 'msw';
import type {
  Address,
  BookQuery,
  BookSummary,
  Format,
  NewReview,
  Order,
  OrderStatus,
  PaymentRequest,
  Review,
} from '@/api/types';
import { API_BASE_URL } from '@/api/config';
import { buildCart, MOCK_COUPONS, validateAddress } from '@/mocks/cartMath';
import {
  MOCK_FORMATS,
  MOCK_LANGUAGES,
  mockAuthors,
  mockBookDetails,
  mockBooks,
  mockCategories,
  mockSections,
} from '@/mocks/data';
import { findBook, nextId, store } from '@/mocks/store';

const url = (path: string) => `${API_BASE_URL}${path}`;
const HOURS_48_MS = 48 * 60 * 60 * 1000;

// ---- helpers --------------------------------------------------------------------------------

const error = (status: number, code: string, message: string, fieldErrors?: { field: string; message: string }[]) =>
  HttpResponse.json({ code, message, ...(fieldErrors ? { fieldErrors } : {}) }, { status });

const unauthorized = () => error(401, 'UNAUTHENTICATED', 'Authentication required.');
const notFound = () => error(404, 'NOT_FOUND', 'Not found.');

async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

const flagPurchased = (book: BookSummary): BookSummary =>
  store.purchasedBookIds.has(book.id) ? { ...book, previouslyPurchased: true } : book;

const pick = (ids: string[]) =>
  ids.map((id) => findBook(id)).filter((b): b is BookSummary => Boolean(b)).map(flagPurchased);

function paginate<T>(items: T[], page: number, pageSize: number) {
  const safeSize = Math.min(Math.max(pageSize, 1), 50);
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const safePage = Math.min(Math.max(page, 1), totalPages);
  return {
    items: items.slice((safePage - 1) * safeSize, safePage * safeSize),
    page: safePage,
    pageSize: safeSize,
    totalItems: items.length,
    totalPages,
  };
}

const num = (value: string | null): number | undefined => {
  if (value === null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

function parseBookQuery(searchParams: URLSearchParams): BookQuery {
  return {
    category: searchParams.get('category') ?? undefined,
    q: searchParams.get('q') ?? undefined,
    language: searchParams.get('language') ?? undefined,
    format: (searchParams.get('format') as Format | null) ?? undefined,
    minPrice: num(searchParams.get('minPrice')),
    maxPrice: num(searchParams.get('maxPrice')),
    publisherId: searchParams.get('publisherId') ?? undefined,
    authorId: searchParams.get('authorId') ?? undefined,
    sort: searchParams.get('sort') ?? undefined,
    page: num(searchParams.get('page')),
    pageSize: num(searchParams.get('pageSize')),
  };
}

function searchBooks(query: BookQuery): BookSummary[] {
  const details = new Map(mockBookDetails.map((d) => [d.id, d]));
  const needle = query.q?.trim().toLowerCase();

  const results = mockBooks.filter((book) => {
    const detail = details.get(book.id);
    if (!detail) return false;
    if (query.category && detail.category.slug !== query.category) return false;
    if (query.language && detail.language !== query.language) return false;
    if (query.format && book.format !== query.format) return false;
    if (query.minPrice !== undefined && book.price.amount < query.minPrice) return false;
    if (query.maxPrice !== undefined && book.price.amount > query.maxPrice) return false;
    if (query.publisherId && detail.publisher.id !== query.publisherId) return false;
    if (query.authorId && !book.authors.some((a) => a.id === query.authorId)) return false;
    if (needle) {
      const haystack = `${book.title} ${book.authors.map((a) => a.name).join(' ')} ${book.shortDescription}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });

  switch (query.sort) {
    case 'price-asc':
      results.sort((a, b) => a.price.amount - b.price.amount);
      break;
    case 'price-desc':
      results.sort((a, b) => b.price.amount - a.price.amount);
      break;
    case 'rating':
      results.sort((a, b) => (b.rating?.average ?? 0) - (a.rating?.average ?? 0));
      break;
    default:
      break; // relevance = catalogue order
  }
  return results.map(flagPurchased);
}

function toOrderSummary(order: Order) {
  return {
    id: order.id,
    placedAt: order.placedAt,
    status: order.status,
    itemCount: order.items.reduce((sum, line) => sum + line.quantity, 0),
    total: order.totals.total,
    cancellableUntil: order.cancellableUntil,
    coverUrls: order.items.slice(0, 3).map((line) => line.book.coverUrl),
  };
}

// ---- handlers -------------------------------------------------------------------------------

export const handlers = [
  // Auth
  rest.post(url('/auth/login'), async ({ request }) => {
    const body = await readJson<{ email?: string; password?: string }>(request);
    // Mock rule (no real credentials anywhere): any valid e-mail with a password of 8+ characters.
    if (!body?.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email) || (body.password ?? '').length < 8) {
      return error(401, 'INVALID_CREDENTIALS', 'Invalid credentials.');
    }
    const name = body.email.split('@')[0].replace(/[._-]+/g, ' ');
    store.user = { id: 'user-1', name: name.replace(/\b\w/g, (c) => c.toUpperCase()), email: body.email };
    return HttpResponse.json({ user: store.user });
  }),

  rest.post(url('/auth/register'), async ({ request }) => {
    const body = await readJson<{ name?: string; email?: string; password?: string }>(request);
    const fieldErrors: { field: string; message: string }[] = [];
    if (!body?.name?.trim()) fieldErrors.push({ field: 'name', message: 'Name is required.' });
    if (!body?.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
      fieldErrors.push({ field: 'email', message: 'Enter a valid e-mail address.' });
    }
    if ((body?.password ?? '').length < 8) {
      fieldErrors.push({ field: 'password', message: 'Use at least 8 characters.' });
    }
    if (fieldErrors.length > 0) return error(422, 'VALIDATION_FAILED', 'Invalid input.', fieldErrors);

    store.user = { id: 'user-1', name: body!.name!.trim(), email: body!.email! };
    return HttpResponse.json({ user: store.user }, { status: 201 });
  }),

  rest.post(url('/auth/logout'), () => {
    store.user = null;
    return new HttpResponse(null, { status: 204 });
  }),

  rest.get(url('/auth/me'), () => (store.user ? HttpResponse.json({ user: store.user }) : unauthorized())),

  // Catalogue
  rest.get(url('/categories'), () => HttpResponse.json({ items: mockCategories })),

  rest.get(url('/books/sections'), () =>
    HttpResponse.json({
      recommended: pick(mockSections.recommendedIds),
      bestsellers: pick(mockSections.bestsellerIds),
      newLaunches: pick(mockSections.newLaunchIds),
    }),
  ),

  rest.get(url('/books/filters'), () => {
    const prices = mockBooks.map((b) => b.price.amount);
    return HttpResponse.json({
      languages: MOCK_LANGUAGES,
      formats: MOCK_FORMATS,
      priceRange: { min: Math.min(...prices), max: Math.max(...prices) },
      sorts: [
        { id: 'relevance', label: 'Relevance' },
        { id: 'price-asc', label: 'Price: low to high' },
        { id: 'price-desc', label: 'Price: high to low' },
        { id: 'rating', label: 'Rating' },
      ],
    });
  }),

  rest.get(url('/books'), ({ request }) => {
    const query = parseBookQuery(new URL(request.url).searchParams);
    return HttpResponse.json(paginate(searchBooks(query), query.page ?? 1, query.pageSize ?? 12));
  }),

  rest.get(url('/books/:id/related'), ({ params }) => {
    const detail = mockBookDetails.find((b) => b.id === params.id);
    if (!detail) return notFound();
    const related = mockBooks
      .filter((b) => b.id !== detail.id)
      .sort((a, b) => Number(b.genres.some((g) => detail.genres.some((d) => d.id === g.id))) - Number(a.genres.some((g) => detail.genres.some((d) => d.id === g.id))))
      .slice(0, 3)
      .map(flagPurchased);
    return HttpResponse.json({ items: related });
  }),

  rest.get(url('/books/:id/reviews'), ({ params, request }) => {
    if (!mockBookDetails.some((b) => b.id === params.id)) return notFound();
    const search = new URL(request.url).searchParams;
    const list = store.reviews[params.id as string] ?? [];
    return HttpResponse.json(paginate(list, num(search.get('page')) ?? 1, num(search.get('pageSize')) ?? 10));
  }),

  rest.post(url('/books/:id/reviews'), async ({ params, request }) => {
    if (!store.user) return unauthorized();
    if (!mockBookDetails.some((b) => b.id === params.id)) return notFound();

    const body = await readJson<Partial<NewReview>>(request);
    const fieldErrors: { field: string; message: string }[] = [];
    const rating = body?.rating;
    const text = body?.text?.trim() ?? '';
    if (!Number.isInteger(rating) || (rating as number) < 1 || (rating as number) > 5) {
      fieldErrors.push({ field: 'rating', message: 'Choose a rating from 1 to 5.' });
    }
    if (text.length < 1 || text.length > 320) {
      fieldErrors.push({ field: 'text', message: 'Write between 1 and 320 characters.' });
    }
    if (fieldErrors.length > 0) return error(422, 'VALIDATION_FAILED', 'Invalid input.', fieldErrors);

    const review: Review = {
      id: nextId('rev'),
      userName: store.user.name,
      rating: rating as number,
      text,
      createdAt: new Date().toISOString(),
    };
    const key = params.id as string;
    store.reviews[key] = [review, ...(store.reviews[key] ?? [])];
    return HttpResponse.json(review, { status: 201 });
  }),

  rest.get(url('/books/:id'), ({ params }) => {
    const detail = mockBookDetails.find((b) => b.id === params.id);
    return detail ? HttpResponse.json(flagPurchased(detail)) : notFound();
  }),

  rest.get(url('/authors/:id'), ({ params }) => {
    const found = mockAuthors.find((a) => a.id === params.id);
    return found ? HttpResponse.json(found) : notFound();
  }),

  // Me
  rest.get(url('/me/recommendations'), () => {
    if (!store.user) return unauthorized();
    const unseen = mockBooks.filter((b) => !store.purchasedBookIds.has(b.id)).slice(0, 3);
    return HttpResponse.json({ items: (unseen.length > 0 ? unseen : mockBooks.slice(0, 3)).map(flagPurchased) });
  }),

  rest.get(url('/me/wishlist'), () =>
    store.user ? HttpResponse.json({ items: pick([...store.wishlist]) }) : unauthorized(),
  ),
  rest.put(url('/me/wishlist/:bookId'), ({ params }) => {
    if (!store.user) return unauthorized();
    if (!findBook(params.bookId as string)) return notFound();
    store.wishlist.add(params.bookId as string);
    return new HttpResponse(null, { status: 204 });
  }),
  rest.delete(url('/me/wishlist/:bookId'), ({ params }) => {
    if (!store.user) return unauthorized();
    store.wishlist.delete(params.bookId as string);
    return new HttpResponse(null, { status: 204 });
  }),

  rest.get(url('/me/writers'), () =>
    store.user
      ? HttpResponse.json({ items: mockAuthors.filter((a) => store.writers.has(a.id)) })
      : unauthorized(),
  ),
  rest.put(url('/me/writers/:authorId'), ({ params }) => {
    if (!store.user) return unauthorized();
    if (!mockAuthors.some((a) => a.id === params.authorId)) return notFound();
    store.writers.add(params.authorId as string);
    return new HttpResponse(null, { status: 204 });
  }),
  rest.delete(url('/me/writers/:authorId'), ({ params }) => {
    if (!store.user) return unauthorized();
    store.writers.delete(params.authorId as string);
    return new HttpResponse(null, { status: 204 });
  }),

  rest.get(url('/me/gift-points'), () =>
    store.user
      ? HttpResponse.json({ balance: store.giftPointsBalance - store.giftPointsRedeemed })
      : unauthorized(),
  ),

  rest.get(url('/me/addresses'), () =>
    store.user ? HttpResponse.json({ items: store.addresses }) : unauthorized(),
  ),
  rest.post(url('/me/addresses'), async ({ request }) => {
    if (!store.user) return unauthorized();
    const body = await readJson<Address>(request);
    const fieldErrors = validateAddress(body ?? {});
    if (!body || fieldErrors.length > 0) return error(422, 'VALIDATION_FAILED', 'Invalid input.', fieldErrors);
    const created: Address = { ...body, id: nextId('addr') };
    store.addresses.push(created);
    return HttpResponse.json(created, { status: 201 });
  }),
  rest.put(url('/me/addresses/:id'), async ({ params, request }) => {
    if (!store.user) return unauthorized();
    const index = store.addresses.findIndex((a) => a.id === params.id);
    if (index < 0) return notFound();
    const body = await readJson<Address>(request);
    const fieldErrors = validateAddress(body ?? {});
    if (!body || fieldErrors.length > 0) return error(422, 'VALIDATION_FAILED', 'Invalid input.', fieldErrors);
    store.addresses[index] = { ...body, id: params.id as string };
    return HttpResponse.json(store.addresses[index]);
  }),
  rest.delete(url('/me/addresses/:id'), ({ params }) => {
    if (!store.user) return unauthorized();
    store.addresses = store.addresses.filter((a) => a.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),

  // Cart
  rest.get(url('/cart'), () => (store.user ? HttpResponse.json(buildCart()) : unauthorized())),

  rest.post(url('/cart/items'), async ({ request }) => {
    if (!store.user) return unauthorized();
    const body = await readJson<{ bookId?: string; quantity?: number }>(request);
    const quantity = body?.quantity ?? 1;
    if (!body?.bookId || !findBook(body.bookId)) return notFound();
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      return error(422, 'VALIDATION_FAILED', 'Invalid quantity.', [{ field: 'quantity', message: 'Choose 1 to 10.' }]);
    }
    store.cart.set(body.bookId, Math.min(10, (store.cart.get(body.bookId) ?? 0) + quantity));
    return HttpResponse.json(buildCart(), { status: 201 });
  }),

  rest.patch(url('/cart/items/:bookId'), async ({ params, request }) => {
    if (!store.user) return unauthorized();
    const bookId = params.bookId as string;
    if (!store.cart.has(bookId)) return notFound();
    const body = await readJson<{ quantity?: number }>(request);
    const quantity = body?.quantity;
    if (!Number.isInteger(quantity) || (quantity as number) < 1 || (quantity as number) > 10) {
      return error(422, 'VALIDATION_FAILED', 'Invalid quantity.', [{ field: 'quantity', message: 'Choose 1 to 10.' }]);
    }
    store.cart.set(bookId, quantity as number);
    return HttpResponse.json(buildCart());
  }),

  rest.delete(url('/cart/items/:bookId'), ({ params }) => {
    if (!store.user) return unauthorized();
    store.cart.delete(params.bookId as string);
    return HttpResponse.json(buildCart());
  }),

  rest.post(url('/cart/coupon'), async ({ request }) => {
    if (!store.user) return unauthorized();
    const body = await readJson<{ code?: string }>(request);
    const code = body?.code?.trim().toUpperCase() ?? '';
    if (!(code in MOCK_COUPONS)) {
      return error(422, 'INVALID_COUPON', 'Invalid coupon.', [{ field: 'code', message: 'This coupon is not valid.' }]);
    }
    store.couponCode = code;
    return HttpResponse.json(buildCart());
  }),

  rest.delete(url('/cart/coupon'), () => {
    if (!store.user) return unauthorized();
    store.couponCode = null;
    return HttpResponse.json(buildCart());
  }),

  rest.post(url('/cart/gift-points'), async ({ request }) => {
    if (!store.user) return unauthorized();
    const body = await readJson<{ points?: number }>(request);
    const points = body?.points;
    if (!Number.isInteger(points) || (points as number) < 0 || (points as number) > store.giftPointsBalance) {
      return error(422, 'VALIDATION_FAILED', 'Invalid points.', [{ field: 'points', message: 'Enter a valid number of points.' }]);
    }
    store.giftPointsRedeemed = points as number;
    return HttpResponse.json(buildCart());
  }),

  // Checkout and payment
  rest.post(url('/checkout/sessions'), async ({ request }) => {
    if (!store.user) return unauthorized();
    const cart = buildCart();
    if (cart.items.length === 0) return error(409, 'EMPTY_CART', 'Cart is empty.');

    const body = await readJson<{ addressId?: string; address?: Address }>(request);
    let address: Address | undefined;
    if (body?.addressId) {
      address = store.addresses.find((a) => a.id === body.addressId);
      if (!address) return notFound();
    } else if (body?.address) {
      const fieldErrors = validateAddress(body.address);
      if (fieldErrors.length > 0) return error(422, 'VALIDATION_FAILED', 'Invalid input.', fieldErrors);
      address = body.address;
    } else {
      return error(400, 'BAD_REQUEST', 'Address required.');
    }

    const sessionId = nextId('cs');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    store.checkoutSessions.set(sessionId, { sessionId, address, payablePaise: cart.total.amount, expiresAt });
    return HttpResponse.json(
      { sessionId, payable: cart.total, expiresAt },
      { status: 201 },
    );
  }),

  rest.post(url('/payments'), async ({ request }) => {
    if (!store.user) return unauthorized();
    const body = await readJson<PaymentRequest>(request);
    const session = body ? store.checkoutSessions.get(body.sessionId) : undefined;
    if (!body || !session) return error(409, 'SESSION_INVALID', 'Checkout session is no longer valid.');
    if (Date.parse(session.expiresAt) < Date.now()) {
      store.checkoutSessions.delete(session.sessionId);
      return error(409, 'SESSION_EXPIRED', 'Checkout session expired.');
    }
    if (!['CARD', 'UPI', 'WALLET'].includes(body.method) || !body.paymentToken) {
      return error(400, 'BAD_REQUEST', 'Invalid payment request.');
    }
    // Mock gateway rule: this token simulates a declined payment so the failure path can be tested.
    if (body.paymentToken === 'tok_declined') return error(402, 'PAYMENT_DECLINED', 'Payment declined.');

    const cart = buildCart();
    const placedAt = new Date();
    const order: Order = {
      id: nextId('ord'),
      placedAt: placedAt.toISOString(),
      status: 'PLACED',
      items: cart.items,
      totals: { subtotal: cart.subtotal, tax: cart.tax, deliveryCharges: cart.deliveryCharges, total: cart.total },
      address: session.address,
      cancellableUntil: new Date(placedAt.getTime() + HOURS_48_MS).toISOString(),
    };
    store.orders.unshift(order);
    cart.items.forEach((line) => store.purchasedBookIds.add(line.book.id));
    store.giftPointsBalance -= store.giftPointsRedeemed;
    store.cart.clear();
    store.couponCode = null;
    store.giftPointsRedeemed = 0;
    store.checkoutSessions.delete(session.sessionId);
    return HttpResponse.json({ orderId: order.id, status: order.status }, { status: 201 });
  }),

  // Orders
  rest.get(url('/orders'), ({ request }) => {
    if (!store.user) return unauthorized();
    const search = new URL(request.url).searchParams;
    return HttpResponse.json(
      paginate(store.orders.map(toOrderSummary), num(search.get('page')) ?? 1, num(search.get('pageSize')) ?? 10),
    );
  }),

  rest.get(url('/orders/:id'), ({ params }) => {
    if (!store.user) return unauthorized();
    const order = store.orders.find((o) => o.id === params.id);
    return order ? HttpResponse.json(order) : notFound();
  }),

  rest.post(url('/orders/:id/cancel'), ({ params }) => {
    if (!store.user) return unauthorized();
    const order = store.orders.find((o) => o.id === params.id);
    if (!order) return notFound();
    if (order.status !== 'PLACED' || Date.now() > Date.parse(order.cancellableUntil)) {
      return error(409, 'CANCEL_NOT_ALLOWED', 'Order can no longer be cancelled.');
    }
    order.status = 'CANCELLED' satisfies OrderStatus;
    return HttpResponse.json(order);
  }),

  rest.post(url('/orders/:id/return'), async ({ params, request }) => {
    if (!store.user) return unauthorized();
    const order = store.orders.find((o) => o.id === params.id);
    if (!order) return notFound();
    const body = await readJson<{ reason?: string }>(request);
    if (!body?.reason?.trim()) {
      return error(422, 'VALIDATION_FAILED', 'Invalid input.', [{ field: 'reason', message: 'A reason is required.' }]);
    }
    if (order.status !== 'DELIVERED') return error(409, 'RETURN_NOT_ALLOWED', 'Only delivered orders can be returned.');
    order.status = 'RETURNED';
    return HttpResponse.json(order);
  }),
];
