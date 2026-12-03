import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { mockBooks } from '@/mocks/data';
import { store } from '@/mocks/store';
import { renderApp, guestAuth, signedInAuth } from '@/test/renderApp';

/** Waits until no skeleton or spinner is left, so axe checks the loaded page and nothing updates after the test. */
async function settled() {
  await waitFor(() => {
    expect(document.querySelector('.MuiSkeleton-root, [role="progressbar"]')).toBeNull();
  });
}

/**
 * Automated accessibility checks (axe-core, WCAG 2.1 A/AA rules) on the main screens.
 * jsdom has no layout or painting, so `color-contrast` cannot run here; the palette's contrast
 * is checked by `src/theme/theme.test.ts` instead.
 */
async function violationsOf(container: HTMLElement) {
  await settled();
  const result = await axe.run(container, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    rules: { 'color-contrast': { enabled: false } },
  });
  return result.violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(' | ')})`,
  );
}

function signIn() {
  store.user = { id: 'user-1', name: 'Asha Rao', email: 'asha@example.com' };
}

function seedOrder() {
  const book = mockBooks.find((b) => b.id === 'joy-of-minimalism')!;
  const placedAt = new Date();
  store.orders.push({
    id: 'ord-a',
    placedAt: placedAt.toISOString(),
    status: 'PLACED',
    items: [{ book, quantity: 1, lineTotal: book.price }],
    totals: {
      subtotal: book.price,
      tax: { amount: 1788, currency: 'INR' },
      deliveryCharges: { amount: 4000, currency: 'INR' },
      total: { amount: 20688, currency: 'INR' },
    },
    address: store.addresses[0],
    cancellableUntil: new Date(placedAt.getTime() + 48 * 3_600_000).toISOString(),
  });
}

describe('accessibility (axe, WCAG 2.1 AA)', () => {
  it('catalogue landing page', async () => {
    const { container } = renderApp('/');
    await screen.findAllByRole('link', { name: 'Joy of Minimalism' });
    expect(await violationsOf(container)).toEqual([]);
  });

  it('category page', async () => {
    const { container } = renderApp('/category/self-help');
    await screen.findAllByRole('link', { name: 'Joy of Minimalism' });
    expect(await violationsOf(container)).toEqual([]);
  });

  it('book detail page', async () => {
    const { container } = renderApp('/books/joy-of-minimalism');
    await screen.findByRole('heading', { level: 1, name: 'Joy of Minimalism' });
    expect(await violationsOf(container)).toEqual([]);
  });

  it('login and register pages', async () => {
    const login = renderApp('/login', guestAuth);
    await screen.findByRole('heading', { name: 'Log in' });
    expect(await violationsOf(login.container)).toEqual([]);
    login.unmount();

    const register = renderApp('/register', guestAuth);
    await screen.findByRole('heading', { name: 'Create your account' });
    expect(await violationsOf(register.container)).toEqual([]);
  });

  it('checkout page with a cart', async () => {
    signIn();
    store.cart.set('joy-of-minimalism', 1);
    store.cart.set('path-to-success', 1);
    const { container } = renderApp('/checkout', signedInAuth);
    await screen.findByRole('region', { name: 'Grand Total' });
    expect(await violationsOf(container)).toEqual([]);
  });

  it('payment dialog', async () => {
    signIn();
    store.cart.set('joy-of-minimalism', 1);
    const session = {
      sessionId: 'cs-a11y',
      payable: { amount: 20_688, currency: 'INR' as const },
      expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    };
    store.checkoutSessions.set(session.sessionId, {
      sessionId: session.sessionId,
      address: store.addresses[0],
      payablePaise: session.payable.amount,
      expiresAt: session.expiresAt,
    });
    const view = renderApp({ pathname: '/checkout/payment', state: { session } }, signedInAuth);
    const dialog = await screen.findByRole('dialog', { name: /Complete Payment/ });
    // Let the open transition (a timer) finish inside act, so its state update is not reported as outside one.
    await act(() => new Promise((resolve) => setTimeout(resolve, 1000)));
    // A modal dialog is rendered in a portal, outside the render container.
    expect(await violationsOf(dialog)).toEqual([]);
    view.unmount(); // before the dialog's transition timers can fire after the test
  });

  it('orders list, order detail, wishlist and writers', async () => {
    signIn();
    seedOrder();
    store.wishlist.add('joy-of-minimalism');
    store.writers.add('daniel-reed');

    for (const [path, ready] of [
      ['/orders', () => screen.findByRole('list', { name: 'Orders' })],
      ['/orders/ord-a', () => screen.findByRole('button', { name: 'Cancel order' })],
      ['/wishlist', () => screen.findByRole('list', { name: 'Wishlist' })],
      ['/writers', () => screen.findByRole('list', { name: 'Followed writers' })],
    ] as const) {
      const view = renderApp(path, signedInAuth);
      await ready();
      expect(await violationsOf(view.container), path).toEqual([]);
      view.unmount();
    }
  });

  it('mobile drawer when open', async () => {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    })) as typeof window.matchMedia;
    const user = userEvent.setup();
    const view = renderApp('/', guestAuth);

    await user.click(await screen.findByRole('button', { name: 'Toggle categories' }));
    const nav = await screen.findByRole('navigation', { name: 'Book categories' });
    await waitFor(() => expect(nav).toBeVisible());
    // Let the slide-in transition (a timer) finish inside act, so its state update is not reported as outside one.
    await act(() => new Promise((resolve) => setTimeout(resolve, 1000)));
    const drawer = nav.closest('.MuiDrawer-paper') as HTMLElement;
    expect(await violationsOf(drawer)).toEqual([]);
    view.unmount(); // before the drawer's transition timers can fire after the test
  });
});
