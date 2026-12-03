import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http as rest } from 'msw';
import type { PaymentLocationState } from '@/features/checkout/hooks';
import { server } from '@/mocks/server';
import { store } from '@/mocks/store';
import { guestAuth, renderApp, signedInAuth } from '@/test/renderApp';

const BASE = 'http://127.0.0.1:8080/api/v1';

function seedCart(...entries: [string, number][]) {
  store.user = { id: 'user-1', name: 'Asha Rao', email: 'asha@example.com' };
  for (const [bookId, quantity] of entries) store.cart.set(bookId, quantity);
}

/** Slide 06's cart: Joy of Minimalism (₹149) and The Path to Success (₹359). */
const slideCart = () => seedCart(['joy-of-minimalism', 1], ['path-to-success', 1]);

const summary = () => screen.getByRole('region', { name: 'Grand Total' });

async function fillAddress(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/First Name/), 'Asha');
  await user.type(screen.getByLabelText(/Last Name/), 'Rao');
  await user.type(screen.getByLabelText(/^Address \*/), '12 Lake View Road');
  await user.type(screen.getByLabelText(/E-mail/), 'asha@example.com');
  await user.type(screen.getByLabelText(/City/), 'Bengaluru');
  await user.type(screen.getByLabelText(/Pin/), '560038');
  await user.type(screen.getByLabelText(/State/), 'Karnataka');
  await user.type(screen.getByLabelText(/Phone Number/), '9876543210');
}

describe('checkout (slide 06)', () => {
  it('sends a guest to log in', async () => {
    renderApp('/checkout', guestAuth);
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it('shows an empty cart with a way back to the catalogue', async () => {
    seedCart();
    renderApp('/checkout', signedInAuth);

    expect(await screen.findByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse books' })).toHaveAttribute('href', '/');
  });

  it('shows a safe error with retry when the cart fails to load', async () => {
    seedCart(['joy-of-minimalism', 1]);
    let fail = true;
    server.use(
      rest.get(`${BASE}/cart`, () =>
        fail ? HttpResponse.json({ message: 'db down' }, { status: 500 }) : undefined,
      ),
    );
    const user = userEvent.setup();
    renderApp('/checkout', signedInAuth);

    const alert = await screen.findByRole('alert', {}, { timeout: 5000 });
    expect(alert).toHaveTextContent('We could not load your cart. Please try again.');
    expect(alert).not.toHaveTextContent('db down');

    fail = false;
    await user.click(within(alert).getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Joy of Minimalism' })).toBeInTheDocument();
  });

  it('lists the cart lines, the address form and the server-computed Grand Total', async () => {
    slideCart();
    renderApp('/checkout', signedInAuth);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Shopping Cart' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Joy of Minimalism' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'The Path to Success' })).toBeInTheDocument();
    // The date sits in its own <time> element, after "Delivery by".
    expect(screen.getAllByText('Mon, 21 Jul')).toHaveLength(2);

    const totals = summary();
    expect(within(totals).getByText('Price (2 items)')).toBeInTheDocument();
    expect(within(totals).getByText('₹508')).toBeInTheDocument();
    expect(within(totals).getByText('₹60.96')).toBeInTheDocument();
    expect(within(totals).getByText('Free')).toBeInTheDocument();
    expect(within(totals).getByText('₹568.96')).toBeInTheDocument();
    expect(within(totals).getByRole('button', { name: 'Pay Now' })).toBeInTheDocument();

    const form = screen.getByRole('form', { name: 'Address' });
    for (const label of [
      'First Name',
      'Last Name',
      'Address',
      'Address Line 2',
      'E-mail',
      'City',
      'Pin',
      'State',
      'Country',
      'Phone Number',
    ]) {
      // Required fields render as "Label *" (thin space + asterisk).
      expect(within(form).getByLabelText(new RegExp(`^${label}(\\s\\*)?$`))).toBeInTheDocument();
    }
  });

  it('shows the cart count on the header badge', async () => {
    seedCart(['joy-of-minimalism', 2], ['path-to-success', 1]);
    renderApp('/checkout', signedInAuth);

    expect(await screen.findByRole('link', { name: 'Cart, 3 items' })).toBeInTheDocument();
  });

  describe('cart lines', () => {
    it('changes a quantity and shows the new server total', async () => {
      slideCart();
      const user = userEvent.setup();
      renderApp('/checkout', signedInAuth);

      await user.click(
        await screen.findByRole('button', { name: 'Increase quantity of Joy of Minimalism' }),
      );

      await waitFor(() =>
        expect(within(summary()).getByText('Price (3 items)')).toBeInTheDocument(),
      );
      expect(within(summary()).getByText('₹657')).toBeInTheDocument();
      expect(store.cart.get('joy-of-minimalism')).toBe(2);
      expect(screen.getByRole('link', { name: 'Cart, 3 items' })).toBeInTheDocument();
    });

    it('removes a line and confirms with a toast', async () => {
      slideCart();
      const user = userEvent.setup();
      renderApp('/checkout', signedInAuth);

      await user.click(
        await screen.findByRole('button', { name: 'Remove The Path to Success from cart' }),
      );

      expect(
        await screen.findByText('Removed "The Path to Success" from your cart.'),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('heading', { name: 'The Path to Success' }),
      ).not.toBeInTheDocument();
      expect(within(summary()).getByText('Price (1 item)')).toBeInTheDocument();
    });

    it('shows the empty state after the last line is removed', async () => {
      seedCart(['joy-of-minimalism', 1]);
      const user = userEvent.setup();
      renderApp('/checkout', signedInAuth);

      await user.click(
        await screen.findByRole('button', { name: 'Remove Joy of Minimalism from cart' }),
      );

      expect(
        await screen.findByRole('heading', { name: 'Your cart is empty' }),
      ).toBeInTheDocument();
    });
  });

  describe('coupon and gift points', () => {
    it('applies SAVE100 and shows the discount', async () => {
      slideCart();
      const user = userEvent.setup();
      renderApp('/checkout', signedInAuth);

      await user.type(await screen.findByLabelText('Apply Coupon'), 'save100');
      await user.click(screen.getByRole('button', { name: 'Apply' }));

      expect(await screen.findByText('Coupon SAVE100 applied')).toBeInTheDocument();
      expect(within(summary()).getByText('Discount')).toBeInTheDocument();
      expect(within(summary()).getByText('₹100')).toBeInTheDocument();
      expect(within(summary()).getByText('₹468.96')).toBeInTheDocument();
    });

    it('removes an applied coupon', async () => {
      slideCart();
      store.couponCode = 'SAVE100';
      const user = userEvent.setup();
      renderApp('/checkout', signedInAuth);

      await user.click(await screen.findByRole('button', { name: 'Remove coupon' }));

      expect(await screen.findByLabelText('Apply Coupon')).toBeInTheDocument();
      expect(within(summary()).getByText('₹568.96')).toBeInTheDocument();
    });

    it('rejects an unknown coupon without changing the total', async () => {
      slideCart();
      const user = userEvent.setup();
      renderApp('/checkout', signedInAuth);

      await user.type(await screen.findByLabelText('Apply Coupon'), 'NOPE');
      await user.click(screen.getByRole('button', { name: 'Apply' }));

      expect(await screen.findByText('This coupon is not valid.')).toBeInTheDocument();
      expect(within(summary()).getByText('₹568.96')).toBeInTheDocument();
    });

    it('asks for a code before calling the API', async () => {
      slideCart();
      const user = userEvent.setup();
      renderApp('/checkout', signedInAuth);

      await user.click(await screen.findByRole('button', { name: 'Apply' }));

      expect(await screen.findByText('Enter a coupon code.')).toBeInTheDocument();
      expect(store.couponCode).toBeNull();
    });

    it('redeems gift points (1 point = ₹1) and updates the total', async () => {
      slideCart();
      const user = userEvent.setup();
      renderApp('/checkout', signedInAuth);

      expect(await screen.findByText(/Balance: 500 points/)).toBeInTheDocument();
      await user.type(screen.getByLabelText('Gift points'), '50');
      await user.click(screen.getByRole('button', { name: 'Redeem' }));

      expect(await within(summary()).findByText('Gift points discount')).toBeInTheDocument();
      expect(within(summary()).getByText('₹50')).toBeInTheDocument();
      expect(within(summary()).getByText('₹518.96')).toBeInTheDocument();
      expect(store.giftPointsRedeemed).toBe(50);
    });

    it('refuses more points than the balance and non-numbers', async () => {
      slideCart();
      const user = userEvent.setup();
      renderApp('/checkout', signedInAuth);

      await user.type(await screen.findByLabelText('Gift points'), '900');
      await user.click(screen.getByRole('button', { name: 'Redeem' }));
      expect(await screen.findByText('You have 500 points available.')).toBeInTheDocument();

      await user.clear(screen.getByLabelText('Gift points'));
      await user.type(screen.getByLabelText('Gift points'), '1.5');
      await user.click(screen.getByRole('button', { name: 'Redeem' }));
      expect(await screen.findByText('Enter a whole number of points.')).toBeInTheDocument();
      expect(store.giftPointsRedeemed).toBe(0);
    });
  });

  describe('address and Pay Now', () => {
    it('requires every mandatory field and does not start checkout', async () => {
      slideCart();
      const user = userEvent.setup();
      renderApp('/checkout', signedInAuth);

      await user.click(await screen.findByRole('button', { name: 'Pay Now' }));

      expect(await screen.findByText('Enter your first name.')).toBeInTheDocument();
      expect(screen.getByText('Enter your last name.')).toBeInTheDocument();
      expect(screen.getByText('Enter your address.')).toBeInTheDocument();
      expect(screen.getByText('Enter your e-mail address.')).toBeInTheDocument();
      expect(screen.getByText('Enter a 6-digit PIN code.')).toBeInTheDocument();
      expect(screen.getByText('Enter digits only (7 to 14).')).toBeInTheDocument();
      expect(store.checkoutSessions.size).toBe(0);
    });

    it('starts a checkout session with the typed address and opens payment', async () => {
      slideCart();
      const user = userEvent.setup();
      const { router } = renderApp('/checkout', signedInAuth);

      await screen.findByRole('heading', { level: 1, name: 'Shopping Cart' });
      await fillAddress(user);
      await user.click(screen.getByRole('button', { name: 'Pay Now' }));

      await waitFor(() => expect(router.state.location.pathname).toBe('/checkout/payment'));
      const { session } = router.state.location.state as PaymentLocationState;
      expect(session.payable.amount).toBe(56_896);
      expect(store.checkoutSessions.get(session.sessionId)?.address).toMatchObject({
        firstName: 'Asha',
        pin: '560038',
        country: 'India',
        phoneCountryCode: '+91',
      });
    });

    it('"Use Saved Address" fills and locks the form, then sends only the saved id', async () => {
      slideCart();
      const user = userEvent.setup();
      const { router } = renderApp('/checkout', signedInAuth);

      await user.click(await screen.findByRole('checkbox', { name: 'Use Saved Address' }));

      await waitFor(() => expect(screen.getByLabelText(/First Name/)).toHaveValue('Asha'));
      expect(screen.getByLabelText(/First Name/)).toBeDisabled();
      expect(screen.getByLabelText(/City/)).toHaveValue('Bengaluru');

      await user.click(screen.getByRole('button', { name: 'Pay Now' }));

      await waitFor(() => expect(router.state.location.pathname).toBe('/checkout/payment'));
      const { session } = router.state.location.state as PaymentLocationState;
      expect(store.checkoutSessions.get(session.sessionId)?.address.id).toBe('addr-1');
    });

    it('unchecking "Use Saved Address" clears the form for a new address', async () => {
      slideCart();
      const user = userEvent.setup();
      renderApp('/checkout', signedInAuth);

      const box = await screen.findByRole('checkbox', { name: 'Use Saved Address' });
      await user.click(box);
      await waitFor(() => expect(screen.getByLabelText(/First Name/)).toHaveValue('Asha'));
      await user.click(box);

      await waitFor(() => expect(screen.getByLabelText(/First Name/)).toHaveValue(''));
      expect(screen.getByLabelText(/First Name/)).toBeEnabled();
    });

    it('maps server field errors onto the form and stays on the page', async () => {
      slideCart();
      server.use(
        rest.post(`${BASE}/checkout/sessions`, () =>
          HttpResponse.json(
            {
              code: 'VALIDATION_FAILED',
              fieldErrors: [{ field: 'pin', message: 'We do not deliver to this PIN code.' }],
            },
            { status: 422 },
          ),
        ),
      );
      const user = userEvent.setup();
      const { router } = renderApp('/checkout', signedInAuth);

      await screen.findByRole('heading', { level: 1, name: 'Shopping Cart' });
      await fillAddress(user);
      await user.click(screen.getByRole('button', { name: 'Pay Now' }));

      expect(await screen.findByText('We do not deliver to this PIN code.')).toBeInTheDocument();
      expect(router.state.location.pathname).toBe('/checkout');
    });

    it('shows a generic message when checkout cannot start and never the server text', async () => {
      slideCart();
      server.use(
        rest.post(`${BASE}/checkout/sessions`, () =>
          HttpResponse.json({ message: 'stack trace at db.js:12' }, { status: 500 }),
        ),
      );
      const user = userEvent.setup();
      renderApp('/checkout', signedInAuth);

      await screen.findByRole('heading', { level: 1, name: 'Shopping Cart' });
      await fillAddress(user);
      await user.click(screen.getByRole('button', { name: 'Pay Now' }));

      const alerts = await screen.findAllByRole('alert');
      expect(
        alerts.some(
          (alert) => alert.textContent === 'Something went wrong on our side. Please try again.',
        ),
      ).toBe(true);
      expect(screen.queryByText(/stack trace/)).not.toBeInTheDocument();
    });

    it('disables Pay Now while the session is being created, so it cannot be double-submitted', async () => {
      slideCart();
      let calls = 0;
      let release: () => void = () => undefined;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      server.use(
        rest.post(`${BASE}/checkout/sessions`, async () => {
          calls += 1;
          await gate;
          return HttpResponse.json(
            {
              sessionId: 'cs-test',
              payable: { amount: 56_896, currency: 'INR' },
              expiresAt: new Date(Date.now() + 60_000).toISOString(),
            },
            { status: 201 },
          );
        }),
      );
      const user = userEvent.setup();
      const { router } = renderApp('/checkout', signedInAuth);

      await screen.findByRole('heading', { level: 1, name: 'Shopping Cart' });
      await fillAddress(user);
      await user.click(screen.getByRole('button', { name: 'Pay Now' }));

      const waiting = await screen.findByRole('button', { name: 'Please wait…' });
      expect(waiting).toBeDisabled();
      fireEvent.click(waiting); // a disabled button ignores the click

      await act(async () => release());
      await waitFor(() => expect(router.state.location.pathname).toBe('/checkout/payment'));
      expect(calls).toBe(1);
    });
  });
});
