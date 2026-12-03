import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http as rest } from 'msw';
import { server } from '@/mocks/server';
import { store } from '@/mocks/store';
import { passesLuhn } from '@/features/payment/paymentSchemas';
import { renderApp, signedInAuth } from '@/test/renderApp';

const BASE = 'http://127.0.0.1:8080/api/v1';
const VISA = '4242424242424242'; // passes the Luhn check
const NEXT_YEAR = new Date().getFullYear() + 1;

/** Seeds a signed-in user with Joy of Minimalism + The Path to Success (₹568.96) and a live checkout session. */
function seedSession(expiresInMs = 15 * 60 * 1000) {
  store.user = { id: 'user-1', name: 'Asha Rao', email: 'asha@example.com' };
  store.cart.set('joy-of-minimalism', 1);
  store.cart.set('path-to-success', 1);
  const session = {
    sessionId: 'cs-test',
    payable: { amount: 56_896, currency: 'INR' as const },
    expiresAt: new Date(Date.now() + expiresInMs).toISOString(),
  };
  store.checkoutSessions.set(session.sessionId, {
    sessionId: session.sessionId,
    address: store.addresses[0],
    payablePaise: session.payable.amount,
    expiresAt: session.expiresAt,
  });
  return session;
}

function renderPayment(session = seedSession()) {
  return renderApp({ pathname: '/checkout/payment', state: { session } }, signedInAuth);
}

async function fillCard(
  user: ReturnType<typeof userEvent.setup>,
  overrides: Partial<Record<'number' | 'name' | 'cvv' | 'expiry', string>> = {},
) {
  const values = {
    number: VISA,
    name: 'Asha Rao',
    cvv: '123',
    expiry: `12/${NEXT_YEAR}`,
    ...overrides,
  };
  await user.type(screen.getByLabelText(/Card Number/), values.number);
  await user.type(screen.getByLabelText(/Name on Card/), values.name);
  await user.type(screen.getByLabelText(/CVV/), values.cvv);
  await user.type(screen.getByLabelText(/Date of Expiry/), values.expiry);
}

describe('Luhn check', () => {
  it('accepts valid numbers and rejects typos', () => {
    expect(passesLuhn(VISA)).toBe(true);
    expect(passesLuhn('4242424242424241')).toBe(false);
    expect(passesLuhn('79927398713')).toBe(true);
  });
});

describe('payment dialog (slide 07)', () => {
  it('goes back to checkout when there is no session in router state', async () => {
    store.user = { id: 'user-1', name: 'Asha Rao', email: 'asha@example.com' };
    const { router } = renderApp('/checkout/payment', signedInAuth);

    await waitFor(() => expect(router.state.location.pathname).toBe('/checkout'));
  });

  it('goes back to checkout when the session has expired', async () => {
    const session = seedSession(-1000);
    const { router } = renderApp(
      { pathname: '/checkout/payment', state: { session } },
      signedInAuth,
    );

    await waitFor(() => expect(router.state.location.pathname).toBe('/checkout'));
  });

  it('shows the payable amount and the four method tabs', async () => {
    renderPayment();

    const dialog = await screen.findByRole('dialog', { name: /Complete Payment/ });
    expect(within(dialog).getByText('Payable Amount: ₹568.96')).toBeInTheDocument();
    const tabs = within(dialog)
      .getAllByRole('tab')
      .map((tab) => tab.textContent);
    expect(tabs).toEqual(['Credit Card', 'Debit card', 'UPI', 'Wallet']);
    expect(within(dialog).getByRole('tab', { name: 'Credit Card' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(within(dialog).getByRole('form', { name: 'Credit Card payment' })).toBeInTheDocument();
  });

  it('closes back to checkout with Escape', async () => {
    const user = userEvent.setup();
    const { router } = renderPayment();

    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');

    await waitFor(() => expect(router.state.location.pathname).toBe('/checkout'));
  });

  describe('card', () => {
    it('validates every field and sends nothing when invalid', async () => {
      const user = userEvent.setup();
      renderPayment();

      await user.click(await screen.findByRole('button', { name: 'Pay Now' }));
      expect(await screen.findByText('Enter a valid card number.')).toBeInTheDocument();
      expect(screen.getByText('Enter the name on the card.')).toBeInTheDocument();
      expect(screen.getByText('Enter the 3 or 4 digit CVV.')).toBeInTheDocument();
      expect(screen.getByText('Use the format MM/YYYY.')).toBeInTheDocument();
      expect(store.orders).toHaveLength(0);
    });

    it('rejects a number that fails the Luhn check and an expired card', async () => {
      const user = userEvent.setup();
      renderPayment();

      await screen.findByRole('dialog');
      await fillCard(user, { number: '4242424242424241', expiry: '01/2020' });
      await user.click(screen.getByRole('button', { name: 'Pay Now' }));

      expect(await screen.findByText('Enter a valid card number.')).toBeInTheDocument();
      expect(screen.getByText('This card has expired.')).toBeInTheDocument();
      expect(store.orders).toHaveLength(0);
    });

    it('masks the CVV', async () => {
      renderPayment();
      expect(await screen.findByLabelText(/CVV/)).toHaveAttribute('type', 'password');
    });

    it('pays, creates the order, empties the cart and shows the confirmation', async () => {
      const user = userEvent.setup();
      const { router } = renderPayment();

      await screen.findByRole('dialog');
      await fillCard(user);
      await user.click(screen.getByRole('button', { name: 'Pay Now' }));

      await waitFor(() =>
        expect(router.state.location.pathname).toMatch(/^\/checkout\/success\/ord-/),
      );
      expect(
        await screen.findByRole('heading', {
          name: 'Your purchase of the following reads is successful',
        }),
      ).toBeInTheDocument();
      expect(store.orders).toHaveLength(1);
      expect(store.cart.size).toBe(0);

      const list = screen.getByRole('list', { name: 'Purchased books' });
      expect(within(list).getByRole('heading', { name: 'Joy of Minimalism' })).toBeInTheDocument();
      expect(
        within(list).getByRole('heading', { name: 'The Path to Success' }),
      ).toBeInTheDocument();
      expect(within(list).getByText('₹149')).toBeInTheDocument();
      expect(within(list).getByText('₹359')).toBeInTheDocument();
    });

    it('sends only the gateway token: no card number, CVV, name or expiry reaches the API', async () => {
      let body = '';
      server.use(
        rest.post(`${BASE}/payments`, async ({ request }) => {
          body = await request.text();
          return HttpResponse.json({ orderId: 'ord-x', status: 'PLACED' }, { status: 201 });
        }),
        rest.get(`${BASE}/orders/ord-x`, () => HttpResponse.json({ ...fakeOrder() })),
      );
      const user = userEvent.setup();
      renderPayment();

      await screen.findByRole('dialog');
      await fillCard(user, { cvv: '987', name: 'Zed Unique' });
      await user.click(screen.getByRole('button', { name: 'Pay Now' }));

      await waitFor(() => expect(body).not.toBe(''));
      const parsed = JSON.parse(body) as Record<string, unknown>;
      expect(Object.keys(parsed).sort()).toEqual(['method', 'paymentToken', 'sessionId']);
      expect(parsed.method).toBe('CARD');
      expect(String(parsed.paymentToken)).toMatch(/^tok_/);
      for (const secret of [VISA, '987', 'Zed Unique', `12/${NEXT_YEAR}`, '4242']) {
        expect(body).not.toContain(secret);
      }
    });

    it('works the same from the Debit card tab', async () => {
      const user = userEvent.setup();
      const { router } = renderPayment();

      await user.click(await screen.findByRole('tab', { name: 'Debit card' }));
      expect(screen.getByRole('form', { name: 'Debit card payment' })).toBeInTheDocument();
      await fillCard(user);
      await user.click(screen.getByRole('button', { name: 'Pay Now' }));

      await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/checkout\/success\//));
    });

    it('clears what was typed when the method changes', async () => {
      const user = userEvent.setup();
      renderPayment();

      await screen.findByRole('dialog');
      await user.type(screen.getByLabelText(/Card Number/), VISA);
      await user.click(screen.getByRole('tab', { name: 'UPI' }));
      await user.click(screen.getByRole('tab', { name: 'Credit Card' }));

      expect(screen.getByLabelText(/Card Number/)).toHaveValue('');
    });
  });

  describe('UPI and wallet', () => {
    it('pays with a valid UPI ID', async () => {
      const user = userEvent.setup();
      const { router } = renderPayment();

      await user.click(await screen.findByRole('tab', { name: 'UPI' }));
      await user.type(screen.getByLabelText(/UPI ID/), 'asha@okbank');
      await user.click(screen.getByRole('button', { name: 'Pay Now' }));

      await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/checkout\/success\//));
      expect(store.orders).toHaveLength(1);
    });

    it('rejects a malformed UPI ID', async () => {
      const user = userEvent.setup();
      renderPayment();

      await user.click(await screen.findByRole('tab', { name: 'UPI' }));
      await user.type(screen.getByLabelText(/UPI ID/), 'not-an-id');
      await user.click(screen.getByRole('button', { name: 'Pay Now' }));

      expect(
        await screen.findByText('Enter a valid UPI ID, for example name@bank.'),
      ).toBeInTheDocument();
      expect(store.orders).toHaveLength(0);
    });

    it('requires a wallet to be chosen, then pays', async () => {
      const user = userEvent.setup();
      const { router } = renderPayment();

      await user.click(await screen.findByRole('tab', { name: 'Wallet' }));
      await user.click(screen.getByRole('button', { name: 'Pay Now' }));
      expect(await screen.findByText('Choose a wallet.')).toBeInTheDocument();

      await user.click(screen.getByRole('combobox', { name: /Wallet/ }));
      await user.click(await screen.findByRole('option', { name: 'Paytm' }));
      await user.click(screen.getByRole('button', { name: 'Pay Now' }));

      await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/checkout\/success\//));
    });
  });

  describe('failures', () => {
    it('shows a decline message, keeps the dialog open and lets the customer retry', async () => {
      server.use(
        rest.post(`${BASE}/payments`, () =>
          HttpResponse.json(
            { code: 'PAYMENT_DECLINED', message: 'issuer says no: 05' },
            { status: 402 },
          ),
        ),
      );
      const user = userEvent.setup();
      const { router } = renderPayment();

      await screen.findByRole('dialog');
      await fillCard(user);
      await user.click(screen.getByRole('button', { name: 'Pay Now' }));

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(
        'Your payment was declined. Please try another payment method.',
      );
      expect(alert).not.toHaveTextContent('issuer says no');
      expect(router.state.location.pathname).toBe('/checkout/payment');
      expect(screen.getByRole('button', { name: 'Pay Now' })).toBeEnabled();
    });

    it('does not also show a global error toast for a handled payment failure', async () => {
      server.use(
        rest.post(`${BASE}/payments`, () =>
          HttpResponse.json({ code: 'PAYMENT_DECLINED' }, { status: 402 }),
        ),
      );
      const user = userEvent.setup();
      renderPayment();

      await screen.findByRole('dialog');
      await fillCard(user);
      await user.click(screen.getByRole('button', { name: 'Pay Now' }));

      await screen.findByRole('alert');
      // Only the dialog's own alert exists; the snackbar would add a second one.
      expect(screen.getAllByRole('alert')).toHaveLength(1);
    });

    it('explains an expired or invalid session and never echoes server text', async () => {
      server.use(
        rest.post(`${BASE}/payments`, () =>
          HttpResponse.json(
            { code: 'SESSION_EXPIRED', message: 'secret internal detail' },
            { status: 409 },
          ),
        ),
      );
      const user = userEvent.setup();
      renderPayment();

      await screen.findByRole('dialog');
      await fillCard(user);
      await user.click(screen.getByRole('button', { name: 'Pay Now' }));

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(
        'This checkout session is no longer valid. Go back to checkout and try again.',
      );
      expect(screen.queryByText(/secret internal detail/)).not.toBeInTheDocument();
    });

    it('shows a generic message for a server error', async () => {
      server.use(
        rest.post(`${BASE}/payments`, () =>
          HttpResponse.json({ message: 'stack trace at pay.js:9' }, { status: 500 }),
        ),
      );
      const user = userEvent.setup();
      renderPayment();

      await screen.findByRole('dialog');
      await fillCard(user);
      await user.click(screen.getByRole('button', { name: 'Pay Now' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Something went wrong on our side. Please try again.',
      );
      expect(screen.queryByText(/stack trace/)).not.toBeInTheDocument();
      expect(store.orders).toHaveLength(0);
    });
  });

  it('cannot be double-submitted: one request, button disabled and tabs locked while it runs', async () => {
    let calls = 0;
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      rest.post(`${BASE}/payments`, async () => {
        calls += 1;
        await gate;
        return HttpResponse.json({ orderId: 'ord-x', status: 'PLACED' }, { status: 201 });
      }),
      rest.get(`${BASE}/orders/ord-x`, () => HttpResponse.json(fakeOrder())),
    );
    const user = userEvent.setup();
    const { router } = renderPayment();

    await screen.findByRole('dialog');
    await fillCard(user);
    const form = screen.getByRole('form', { name: 'Credit Card payment' });
    await user.click(screen.getByRole('button', { name: 'Pay Now' }));

    const processing = await screen.findByRole('button', { name: 'Processing…' });
    expect(processing).toBeDisabled();
    expect(screen.getByRole('tab', { name: 'UPI' })).toBeDisabled();
    fireEvent.submit(form); // a second submit while the first is running
    fireEvent.submit(form);

    await act(async () => release());
    await waitFor(() => expect(router.state.location.pathname).toBe('/checkout/success/ord-x'));
    expect(calls).toBe(1);
  });
});

/** A minimal order for tests that stub the payment endpoint themselves. */
function fakeOrder() {
  const lines = [...store.cart.keys()].length;
  return {
    id: 'ord-x',
    placedAt: new Date().toISOString(),
    status: 'PLACED',
    items: [],
    totals: {
      subtotal: { amount: 0, currency: 'INR' },
      tax: { amount: 0, currency: 'INR' },
      deliveryCharges: { amount: 0, currency: 'INR' },
      total: { amount: lines, currency: 'INR' },
    },
    address: store.addresses[0],
    cancellableUntil: new Date(Date.now() + 1000).toISOString(),
  };
}

describe('purchase confirmation (slide 09)', () => {
  async function placeOrder() {
    const session = seedSession();
    const user = userEvent.setup();
    const view = renderPayment(session);
    await screen.findByRole('dialog');
    await fillCard(user);
    await user.click(screen.getByRole('button', { name: 'Pay Now' }));
    await screen.findByRole('heading', {
      name: 'Your purchase of the following reads is successful',
    });
    return { user, ...view };
  }

  it('lists the purchased books with price and delivery date, and "Continue your Shopping" goes home', async () => {
    const { user, router } = await placeOrder();

    expect(
      screen.getByRole('dialog', { name: 'Your purchase of the following reads is successful' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Mon, 21 Jul')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Continue your Shopping' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('empties the header cart badge after the purchase', async () => {
    await placeOrder();
    // The modal confirmation hides the header from the accessibility tree, hence `hidden: true`.
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Cart, 0 items', hidden: true })).toBeInTheDocument(),
    );
  });

  it('Back from the confirmation does not return to the payment dialog', async () => {
    const { router } = await placeOrder();
    // The payment entry was replaced, so history has no /checkout/payment left.
    expect(router.state.historyAction).toBe('REPLACE');
    expect(router.state.location.pathname).toMatch(/^\/checkout\/success\//);
  });

  it('shows "Order not found" for an unknown order', async () => {
    store.user = { id: 'user-1', name: 'Asha Rao', email: 'asha@example.com' };
    renderApp('/checkout/success/ord-nope', signedInAuth);

    expect(await screen.findByRole('heading', { name: 'Order not found' })).toBeInTheDocument();
    expect(
      within(screen.getByRole('main')).getByRole('link', { name: 'My Orders' }),
    ).toHaveAttribute('href', '/orders');
  });

  it('shows a safe error with retry when the order cannot be loaded', async () => {
    store.user = { id: 'user-1', name: 'Asha Rao', email: 'asha@example.com' };
    server.use(
      rest.get(`${BASE}/orders/ord-1`, () => HttpResponse.json({ message: 'db' }, { status: 500 })),
    );
    renderApp('/checkout/success/ord-1', signedInAuth);

    const alert = await screen.findByRole('alert', {}, { timeout: 5000 });
    expect(alert).toHaveTextContent('We could not load your order. Please try again.');
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
