import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http as rest } from 'msw';
import type { Order, OrderStatus } from '@/api/types';
import { mockBooks } from '@/mocks/data';
import { server } from '@/mocks/server';
import { store } from '@/mocks/store';
import { renderApp, guestAuth, signedInAuth } from '@/test/renderApp';

const BASE = 'http://127.0.0.1:8080/api/v1';
const HOUR_MS = 60 * 60 * 1000;

function signIn() {
  store.user = { id: 'user-1', name: 'Asha Rao', email: 'asha@example.com' };
}

/** Adds an order for Joy of Minimalism (₹149) placed `hoursAgo` hours ago. */
function seedOrder(
  id: string,
  { hoursAgo = 1, status = 'PLACED' }: { hoursAgo?: number; status?: OrderStatus } = {},
): Order {
  const book = mockBooks.find((b) => b.id === 'joy-of-minimalism')!;
  const placedAt = new Date(Date.now() - hoursAgo * HOUR_MS);
  const order: Order = {
    id,
    placedAt: placedAt.toISOString(),
    status,
    items: [{ book, quantity: 2, lineTotal: { amount: book.price.amount * 2, currency: 'INR' } }],
    totals: {
      subtotal: { amount: 29_800, currency: 'INR' },
      tax: { amount: 3_576, currency: 'INR' },
      deliveryCharges: { amount: 0, currency: 'INR' },
      total: { amount: 33_376, currency: 'INR' },
    },
    address: store.addresses[0],
    cancellableUntil: new Date(placedAt.getTime() + 48 * HOUR_MS).toISOString(),
  };
  store.orders.push(order);
  return order;
}

describe('orders list', () => {
  it('shows an empty state with a way back to the catalogue', async () => {
    signIn();
    renderApp('/orders', signedInAuth);

    expect(await screen.findByText('No orders yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse books' })).toHaveAttribute('href', '/');
  });

  it('lists each order with its status, total and a link to the detail page', async () => {
    signIn();
    seedOrder('ord-a');
    seedOrder('ord-b', { hoursAgo: 100, status: 'DELIVERED' });
    renderApp('/orders', signedInAuth);

    const list = await screen.findByRole('list', { name: 'Orders' });
    const rows = within(list).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText('Order ord-a')).toBeInTheDocument();
    expect(within(rows[0]).getByText('Placed')).toBeInTheDocument();
    expect(within(rows[0]).getByText(/2 items/)).toBeInTheDocument();
    expect(within(rows[0]).getByText(/₹333\.76/)).toBeInTheDocument();
    expect(within(rows[1]).getByText('Delivered')).toBeInTheDocument();
    expect(within(rows[0]).getByRole('link', { name: 'View order ord-a' })).toHaveAttribute(
      'href',
      '/orders/ord-a',
    );
  });

  it('pages through long histories using the ?page param', async () => {
    signIn();
    for (let i = 1; i <= 12; i += 1) seedOrder(`ord-${i}`);
    const user = userEvent.setup();
    const { router } = renderApp('/orders', signedInAuth);

    const list = await screen.findByRole('list', { name: 'Orders' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(10);

    await user.click(screen.getByRole('button', { name: 'Go to page 2' }));

    await waitFor(() => expect(router.state.location.search).toBe('?page=2'));
    await waitFor(() =>
      expect(
        within(screen.getByRole('list', { name: 'Orders' })).getAllByRole('listitem'),
      ).toHaveLength(2),
    );
  });

  it('shows a safe error with retry when the request fails', async () => {
    signIn();
    server.use(
      rest.get(`${BASE}/orders`, () => HttpResponse.json({ message: 'sql dump' }, { status: 500 })),
    );
    renderApp('/orders', signedInAuth);

    const alert = await screen.findByRole('alert');
    expect(alert).not.toHaveTextContent('sql dump');
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});

describe('order detail', () => {
  it('shows the lines, totals and delivery address', async () => {
    signIn();
    seedOrder('ord-a');
    renderApp('/orders/ord-a', signedInAuth);

    expect(
      await screen.findByRole('heading', { level: 1, name: /Order ord-a/ }),
    ).toBeInTheDocument();
    const items = screen.getByRole('list', { name: 'Ordered items' });
    expect(within(items).getByRole('link', { name: 'Joy of Minimalism' })).toHaveAttribute(
      'href',
      '/books/joy-of-minimalism',
    );
    expect(within(items).getByText('Daniel Reed')).toBeInTheDocument();
    expect(within(items).getByText(/Qty 2/)).toBeInTheDocument();
    expect(screen.getByText('Subtotal').parentElement).toHaveTextContent('₹298');
    expect(screen.getByText('Total').parentElement).toHaveTextContent('₹333.76');
    expect(screen.getByText('12 Lake View Road')).toBeInTheDocument();
    expect(screen.getByText('Bengaluru, Karnataka 560038')).toBeInTheDocument();
  });

  it('says so when the order does not exist', async () => {
    signIn();
    renderApp('/orders/nope', signedInAuth);

    expect(await screen.findByText('Order not found')).toBeInTheDocument();
  });

  it('Buy In Again puts the book in the cart', async () => {
    signIn();
    seedOrder('ord-a');
    const user = userEvent.setup();
    renderApp('/orders/ord-a', signedInAuth);

    await user.click(await screen.findByRole('button', { name: 'Buy Joy of Minimalism again' }));

    await waitFor(() => expect(store.cart.get('joy-of-minimalism')).toBe(1));
  });
});

describe('cancel order (48 h window)', () => {
  it('offers cancel inside the window, and cancels after confirmation', async () => {
    signIn();
    seedOrder('ord-a');
    const user = userEvent.setup();
    renderApp('/orders/ord-a', signedInAuth);

    await user.click(await screen.findByRole('button', { name: 'Cancel order' }));
    const dialog = await screen.findByRole('dialog', { name: 'Cancel this order?' });
    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel order' }));

    await waitFor(() => expect(store.orders[0].status).toBe('CANCELLED'));
    expect(await screen.findByText('Order ord-a was cancelled.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument();
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });

  it('keeps the order when the customer chooses "Keep order"', async () => {
    signIn();
    seedOrder('ord-a');
    const user = userEvent.setup();
    renderApp('/orders/ord-a', signedInAuth);

    await user.click(await screen.findByRole('button', { name: 'Cancel order' }));
    const dialog = await screen.findByRole('dialog', { name: 'Cancel this order?' });
    await user.click(within(dialog).getByRole('button', { name: 'Keep order' }));

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Cancel this order?' })).not.toBeInTheDocument(),
    );
    expect(store.orders[0].status).toBe('PLACED');
  });

  it('hides cancel once 48 hours have passed', async () => {
    signIn();
    seedOrder('ord-a', { hoursAgo: 49 });
    renderApp('/orders/ord-a', signedInAuth);

    await screen.findByRole('heading', { level: 1, name: /Order ord-a/ });
    expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument();
  });

  it.each<OrderStatus>(['SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED'])(
    'hides cancel for a %s order',
    async (status) => {
      signIn();
      seedOrder('ord-a', { status });
      renderApp('/orders/ord-a', signedInAuth);

      await screen.findByRole('heading', { level: 1, name: /Order ord-a/ });
      expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument();
    },
  );

  it('explains a 409 from the server without showing its text', async () => {
    signIn();
    seedOrder('ord-a');
    server.use(
      rest.post(`${BASE}/orders/ord-a/cancel`, () =>
        HttpResponse.json(
          { code: 'CANCEL_NOT_ALLOWED', message: 'internal detail' },
          { status: 409 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderApp('/orders/ord-a', signedInAuth);

    await user.click(await screen.findByRole('button', { name: 'Cancel order' }));
    const dialog = await screen.findByRole('dialog', { name: 'Cancel this order?' });
    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel order' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('This order can no longer be cancelled.');
    expect(alert).not.toHaveTextContent('internal detail');
  });
});

describe('return order', () => {
  it.each<OrderStatus>(['PLACED', 'SHIPPED', 'CANCELLED', 'RETURNED'])(
    'is not offered for a %s order',
    async (status) => {
      signIn();
      seedOrder('ord-a', { status });
      renderApp('/orders/ord-a', signedInAuth);

      await screen.findByRole('heading', { level: 1, name: /Order ord-a/ });
      expect(screen.queryByRole('button', { name: 'Return order' })).not.toBeInTheDocument();
    },
  );

  it('requires a reason, then returns a delivered order', async () => {
    signIn();
    seedOrder('ord-a', { hoursAgo: 100, status: 'DELIVERED' });
    const user = userEvent.setup();
    renderApp('/orders/ord-a', signedInAuth);

    await user.click(await screen.findByRole('button', { name: 'Return order' }));
    const dialog = await screen.findByRole('dialog', { name: 'Return this order' });

    await user.click(within(dialog).getByRole('button', { name: 'Request return' }));
    expect(
      within(dialog).getByText('Tell us why you are returning this order.'),
    ).toBeInTheDocument();
    expect(store.orders[0].status).toBe('DELIVERED');

    await user.type(within(dialog).getByLabelText('Reason for return'), 'Pages are torn');
    expect(within(dialog).getByText('14/200')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Request return' }));

    await waitFor(() => expect(store.orders[0].status).toBe('RETURNED'));
    expect(await screen.findByText('Return requested for order ord-a.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Return order' })).not.toBeInTheDocument();
  });

  it('explains a 409 from the server inside the dialog', async () => {
    signIn();
    seedOrder('ord-a', { hoursAgo: 100, status: 'DELIVERED' });
    server.use(
      rest.post(`${BASE}/orders/ord-a/return`, () =>
        HttpResponse.json(
          { code: 'RETURN_NOT_ALLOWED', message: 'internal detail' },
          { status: 409 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderApp('/orders/ord-a', signedInAuth);

    await user.click(await screen.findByRole('button', { name: 'Return order' }));
    const dialog = await screen.findByRole('dialog', { name: 'Return this order' });
    await user.type(within(dialog).getByLabelText('Reason for return'), 'Changed my mind');
    await user.click(within(dialog).getByRole('button', { name: 'Request return' }));

    expect(
      await within(dialog).findByText('This order can no longer be returned.'),
    ).toBeInTheDocument();
    expect(within(dialog).queryByText(/internal detail/)).not.toBeInTheDocument();
  });
});

describe('wishlist', () => {
  it('shows an empty state', async () => {
    signIn();
    renderApp('/wishlist', signedInAuth);

    expect(await screen.findByText('Your wishlist is empty')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse books' })).toHaveAttribute('href', '/');
  });

  it('lists saved books', async () => {
    signIn();
    store.wishlist.add('joy-of-minimalism');
    store.wishlist.add('path-to-success');
    renderApp('/wishlist', signedInAuth);

    const list = await screen.findByRole('list', { name: 'Wishlist' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
  });

  it('moves a book to the cart and removes it from the wishlist', async () => {
    signIn();
    store.wishlist.add('joy-of-minimalism');
    const user = userEvent.setup();
    renderApp('/wishlist', signedInAuth);

    await user.click(await screen.findByRole('button', { name: 'Move Joy of Minimalism to cart' }));

    await waitFor(() => expect(store.cart.get('joy-of-minimalism')).toBe(1));
    expect(await screen.findByText('Your wishlist is empty')).toBeInTheDocument();
    expect(store.wishlist.has('joy-of-minimalism')).toBe(false);
  });

  it('keeps the book on the wishlist when adding to the cart fails', async () => {
    signIn();
    store.wishlist.add('joy-of-minimalism');
    server.use(
      rest.post(`${BASE}/cart/items`, () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 }),
      ),
    );
    const user = userEvent.setup();
    renderApp('/wishlist', signedInAuth);

    await user.click(await screen.findByRole('button', { name: 'Move Joy of Minimalism to cart' }));

    expect(await screen.findByText(/Something went wrong on our side/)).toBeInTheDocument();
    expect(store.wishlist.has('joy-of-minimalism')).toBe(true);
    expect(screen.getByRole('button', { name: 'Move Joy of Minimalism to cart' })).toBeEnabled();
  });

  it('removes a book', async () => {
    signIn();
    store.wishlist.add('joy-of-minimalism');
    const user = userEvent.setup();
    renderApp('/wishlist', signedInAuth);

    await user.click(
      await screen.findByRole('button', { name: 'Remove Joy of Minimalism from wishlist' }),
    );

    expect(await screen.findByText('Your wishlist is empty')).toBeInTheDocument();
    expect(store.cart.size).toBe(0);
  });

  it('shows a safe error with retry when the request fails', async () => {
    signIn();
    server.use(
      rest.get(`${BASE}/me/wishlist`, () =>
        HttpResponse.json({ message: 'sql dump' }, { status: 500 }),
      ),
    );
    renderApp('/wishlist', signedInAuth);

    const alert = await screen.findByRole('alert');
    expect(alert).not.toHaveTextContent('sql dump');
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});

describe('writers', () => {
  it('shows an empty state', async () => {
    signIn();
    renderApp('/writers', signedInAuth);

    expect(await screen.findByText('You are not following any writers')).toBeInTheDocument();
  });

  it('lists followed writers with a link to their page, and unfollows', async () => {
    signIn();
    store.writers.add('daniel-reed');
    const user = userEvent.setup();
    renderApp('/writers', signedInAuth);

    const list = await screen.findByRole('list', { name: 'Followed writers' });
    expect(within(list).getByRole('link', { name: 'Daniel Reed' })).toHaveAttribute(
      'href',
      '/authors/daniel-reed',
    );

    await user.click(within(list).getByRole('button', { name: 'Unfollow Daniel Reed' }));

    expect(await screen.findByText('You are not following any writers')).toBeInTheDocument();
    expect(store.writers.has('daniel-reed')).toBe(false);
  });

  it('follows and unfollows from the author page', async () => {
    signIn();
    const user = userEvent.setup();
    renderApp('/authors/daniel-reed', signedInAuth);

    const follow = await screen.findByRole('button', { name: 'Follow Daniel Reed' });
    await waitFor(() => expect(follow).toBeEnabled());
    await user.click(follow);

    const unfollow = await screen.findByRole('button', { name: 'Unfollow Daniel Reed' });
    expect(unfollow).toHaveAttribute('aria-pressed', 'true');
    expect(store.writers.has('daniel-reed')).toBe(true);

    await waitFor(() => expect(unfollow).toBeEnabled());
    await user.click(unfollow);

    await screen.findByRole('button', { name: 'Follow Daniel Reed' });
    expect(store.writers.has('daniel-reed')).toBe(false);
  });

  it('sends a guest to log in when they follow', async () => {
    const { router } = renderApp('/authors/daniel-reed', guestAuth);

    fireEvent.click(await screen.findByRole('button', { name: 'Follow Daniel Reed' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(store.writers.size).toBe(0);
  });
});
