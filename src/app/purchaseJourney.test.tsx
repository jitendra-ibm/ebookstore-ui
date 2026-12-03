import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { store } from '@/mocks/store';
import { renderAppWithRealAuth } from '@/test/renderApp';

const NEXT_YEAR = new Date().getFullYear() + 1;

/**
 * One long test on purpose: it is the whole journey. It types ~20 fields, so it gets a 60 s budget.
 * The whole purchase journey of slide 01 with the real auth provider, router, query cache and mock API
 * (no faked auth): browse, add to cart (guest is sent to log in), check out, pay, confirm, see the order.
 */
describe('purchase journey', () => {
  it('browse → log in → add to cart → checkout → pay → confirmation → order history', async () => {
    const user = userEvent.setup();
    const { router } = renderAppWithRealAuth('/');

    // 1. Browse the catalogue and open a book.
    await screen.findByRole('heading', { name: 'Catalogue' });
    const bookLinks = await screen.findAllByRole('link', { name: 'Joy of Minimalism' });
    await user.click(bookLinks[0]);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Joy of Minimalism' }),
    ).toBeInTheDocument();

    // 2. A guest who adds to cart is sent to log in and comes back to the same book.
    await user.click(screen.getByRole('button', { name: 'Add to Cart' }));
    await screen.findByRole('heading', { name: 'Log in' });
    await user.type(screen.getByLabelText(/e-mail/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'correct-horse-9');
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/books/joy-of-minimalism'));

    // 3. Add to cart; the header badge follows the cart.
    const add = await screen.findByRole('button', { name: 'Add to Cart' });
    await waitFor(() => expect(add).toBeEnabled());
    await user.click(add);
    await user.click(await screen.findByRole('link', { name: /^Cart, 1 item/ }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Shopping Cart' }),
    ).toBeInTheDocument();

    // 4. The server-computed totals are shown: ₹149 + 12% tax + ₹40 delivery (under ₹300).
    const totals = await screen.findByRole('region', { name: 'Grand Total' });
    expect(within(totals).getByText('₹206.88')).toBeInTheDocument();

    // 5. Address, then Pay Now opens the payment dialog.
    await user.type(screen.getByLabelText(/First Name/), 'Asha');
    await user.type(screen.getByLabelText(/Last Name/), 'Rao');
    await user.type(screen.getByLabelText(/^Address \*/), '12 Lake View Road');
    await user.type(screen.getByLabelText(/E-mail/), 'asha@example.com');
    await user.type(screen.getByLabelText(/City/), 'Bengaluru');
    await user.type(screen.getByLabelText(/Pin/), '560038');
    await user.type(screen.getByLabelText(/State/), 'Karnataka');
    await user.type(screen.getByLabelText(/Phone Number/), '9876543210');
    await user.click(screen.getByRole('button', { name: 'Pay Now' }));
    await screen.findByRole('dialog', { name: /Complete Payment/ });

    // 6. Pay by card.
    await user.type(screen.getByLabelText(/Card Number/), '4242424242424242');
    await user.type(screen.getByLabelText(/Name on Card/), 'Asha Rao');
    await user.type(screen.getByLabelText(/CVV/), '123');
    await user.type(screen.getByLabelText(/Date of Expiry/), `12/${NEXT_YEAR}`);
    await user.click(screen.getByRole('button', { name: 'Pay Now' }));

    // 7. Confirmation lists the book; the cart is empty and an order exists.
    await waitFor(() =>
      expect(router.state.location.pathname).toMatch(/^\/checkout\/success\/ord-/),
    );
    const list = await screen.findByRole('list', { name: 'Purchased books' });
    expect(within(list).getByRole('heading', { name: 'Joy of Minimalism' })).toBeInTheDocument();
    expect(store.cart.size).toBe(0);
    expect(store.orders).toHaveLength(1);

    // 8. The order is in the history and can still be cancelled (inside 48 h).
    await act(() => router.navigate('/orders'));
    const orders = await screen.findByRole('list', { name: 'Orders' });
    expect(within(orders).getAllByRole('listitem')).toHaveLength(1);
    await user.click(within(orders).getByRole('link', { name: /^View order/ }));
    expect(await screen.findByRole('button', { name: 'Cancel order' })).toBeInTheDocument();
  }, 60_000);
});
