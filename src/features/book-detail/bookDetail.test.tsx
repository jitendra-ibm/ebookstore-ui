import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http as rest } from 'msw';
import { server } from '@/mocks/server';
import { store } from '@/mocks/store';
import { renderApp, signedInAuth } from '@/test/renderApp';

const BASE = 'http://127.0.0.1:8080/api/v1';
const PATH = '/books/joy-of-minimalism';

function chooseRating(label: string) {
  // fireEvent, not userEvent: jsdom has no layout, so MUI's hover maths would yield NaN.
  fireEvent.click(
    within(screen.getByRole('form', { name: 'Leave your review' })).getByLabelText(label),
  );
}

function signIn() {
  // The mock API reads the session from its store; the UI auth value is passed to renderApp.
  store.user = { id: 'user-1', name: 'Asha Rao', email: 'asha@example.com' };
}

describe('book detail (slide 05)', () => {
  it('shows the book, its facts and the breadcrumb', async () => {
    renderApp(PATH);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Joy of Minimalism' }),
    ).toBeInTheDocument();

    const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(within(crumbs).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    // The parent grouping has no page, so it must not be a link.
    expect(within(crumbs).getByText('Non-Fiction')).toBeInTheDocument();
    expect(within(crumbs).queryByRole('link', { name: 'Non-Fiction' })).not.toBeInTheDocument();
    expect(within(crumbs).getByRole('link', { name: 'Self-help' })).toHaveAttribute(
      'href',
      '/category/self-help',
    );
    expect(within(crumbs).getByText('Joy of Minimalism')).toHaveAttribute('aria-current', 'page');

    expect(screen.getByRole('img', { name: 'Cover of Joy of Minimalism' })).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Back cover of Joy of Minimalism' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'ABC Publishers' })).toHaveAttribute(
      'href',
      '/publishers/abc-publishers',
    );
    expect(screen.getByText('₹149')).toBeInTheDocument();
    expect(screen.getByText('Mon, 21 Jul')).toBeInTheDocument();
    expect(screen.getByText('Paperback')).toBeInTheDocument();
    expect(screen.getByText('English')).toBeInTheDocument();
    expect(screen.getByText('140 copies sold')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Rated 5\.0 out of 5/ })).toBeInTheDocument();
  });

  it('links the author in the summary', async () => {
    renderApp(PATH);
    await screen.findByRole('heading', { level: 1, name: 'Joy of Minimalism' });
    const links = screen.getAllByRole('link', { name: 'Daniel Reed' });
    links.forEach((link) => expect(link).toHaveAttribute('href', '/authors/daniel-reed'));
  });

  it('shows the author bio under "About the writer"', async () => {
    renderApp(PATH);
    const section = await screen.findByRole('region', { name: 'About the writer' });
    expect(
      await within(section).findByText(/productivity coach based in San Francisco/),
    ).toBeInTheDocument();
    expect(within(section).getByRole('link', { name: 'Daniel Reed' })).toBeInTheDocument();
  });

  it('shows Related Reads without the book itself', async () => {
    renderApp(PATH);
    const panel = await screen.findByRole('complementary', { name: 'Related Reads' });
    const cards = await within(panel).findAllByRole('article');
    expect(cards.map((card) => within(card).getByRole('heading').textContent)).toEqual([
      'The Art of Focus',
      'The Art of Learning',
      'The Path to Success',
    ]);
    expect(within(panel).getByText('₹399')).toBeInTheDocument();
  });

  it('hides Related Reads when there are none', async () => {
    server.use(
      rest.get(`${BASE}/books/joy-of-minimalism/related`, () => HttpResponse.json({ items: [] })),
    );
    renderApp(PATH);
    await screen.findByRole('heading', { level: 1, name: 'Joy of Minimalism' });
    await waitFor(() =>
      expect(
        screen.queryByRole('complementary', { name: 'Related Reads' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('says so for an unknown book', async () => {
    renderApp('/books/does-not-exist');
    expect(await screen.findByRole('heading', { name: 'Book not found' })).toBeInTheDocument();
  });

  it('shows a safe error with retry when the book fails to load', async () => {
    server.use(
      rest.get(`${BASE}/books/joy-of-minimalism`, () =>
        HttpResponse.json({ message: 'sql dump' }, { status: 500 }),
      ),
    );
    renderApp(PATH);

    const alert = await screen.findByRole('alert');
    expect(alert).not.toHaveTextContent('sql dump');

    server.resetHandlers();
    await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Joy of Minimalism' }),
    ).toBeInTheDocument();
  });

  it('renders book text as plain text, never as markup', async () => {
    server.use(
      rest.get(`${BASE}/books/joy-of-minimalism`, async ({ request }) => {
        void request;
        const original = await fetch(`${BASE}/books/art-of-focus`).then((r) => r.json());
        return HttpResponse.json({
          ...original,
          id: 'joy-of-minimalism',
          title: '<img src=x onerror=alert(1)>',
          description: '<b>bold</b>',
        });
      }),
    );
    renderApp(PATH);
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
      '<img src=x onerror=alert(1)>',
    );
    expect(screen.getByText('<b>bold</b>')).toBeInTheDocument();
    expect(document.querySelector('img[src="x"]')).toBeNull();
  });
});

describe('Add to Cart', () => {
  it('sends a guest to log in and remembers the book page', async () => {
    const user = userEvent.setup();
    const { router } = renderApp(PATH);

    await user.click(await screen.findByRole('button', { name: 'Add to Cart' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(router.state.location.state).toMatchObject({ from: { pathname: PATH } });
    expect(store.cart.size).toBe(0);
  });

  it('adds the book to the cart for a signed-in user and confirms with a toast', async () => {
    signIn();
    const user = userEvent.setup();
    renderApp(PATH, signedInAuth);

    await user.click(await screen.findByRole('button', { name: 'Add to Cart' }));

    expect(await screen.findByText('Added "Joy of Minimalism" to your cart.')).toBeInTheDocument();
    expect(store.cart.get('joy-of-minimalism')).toBe(1);
  });

  it('shows a safe error and does not claim success when adding fails', async () => {
    signIn();
    server.use(
      rest.post(`${BASE}/cart/items`, () =>
        HttpResponse.json({ message: 'boom' }, { status: 500 }),
      ),
    );
    const user = userEvent.setup();
    renderApp(PATH, signedInAuth);

    await user.click(await screen.findByRole('button', { name: 'Add to Cart' }));

    expect(
      await screen.findByText('Something went wrong on our side. Please try again.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Added "Joy of Minimalism"/)).not.toBeInTheDocument();
  });
});

describe('Add to Wishlist', () => {
  it('sends a guest to log in', async () => {
    const user = userEvent.setup();
    const { router } = renderApp(PATH);

    await user.click(await screen.findByRole('button', { name: 'Add to Wishlist' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(router.state.location.state).toMatchObject({ from: { pathname: PATH } });
  });

  it('adds and removes the book for a signed-in user', async () => {
    signIn();
    const user = userEvent.setup();
    renderApp(PATH, signedInAuth);

    const add = await screen.findByRole('button', { name: 'Add to Wishlist' });
    await waitFor(() => expect(add).toBeEnabled());
    expect(add).toHaveAttribute('aria-pressed', 'false');
    await user.click(add);

    const inList = await screen.findByRole('button', { name: 'In Wishlist' });
    expect(inList).toHaveAttribute('aria-pressed', 'true');
    expect(store.wishlist.has('joy-of-minimalism')).toBe(true);
    expect(
      await screen.findByText('Added "Joy of Minimalism" to your wishlist.'),
    ).toBeInTheDocument();

    await waitFor(() => expect(inList).toBeEnabled());
    await user.click(inList);
    expect(await screen.findByRole('button', { name: 'Add to Wishlist' })).toBeInTheDocument();
    expect(store.wishlist.has('joy-of-minimalism')).toBe(false);
  });

  it('shows a book already in the wishlist as such', async () => {
    signIn();
    store.wishlist.add('joy-of-minimalism');
    renderApp(PATH, signedInAuth);
    expect(await screen.findByRole('button', { name: 'In Wishlist' })).toBeInTheDocument();
  });
});

describe('reviews', () => {
  it('lists existing reviews with rating and date', async () => {
    renderApp(PATH);
    const section = await screen.findByRole('region', { name: 'Reviews' });

    expect(await within(section).findByRole('heading', { name: 'John Smith' })).toBeInTheDocument();
    expect(within(section).getByText(/accordion component delivers/)).toBeInTheDocument();
    expect(within(section).getByText('30 Jun 2025')).toBeInTheDocument();
  });

  it('shows an empty message for a book without reviews', async () => {
    renderApp('/books/lost-kitten');
    expect(await screen.findByText(/No reviews yet/)).toBeInTheDocument();
  });

  it('asks a guest to log in instead of showing the form', async () => {
    renderApp(PATH);
    const section = await screen.findByRole('region', { name: 'Reviews' });
    expect(within(section).getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
    expect(within(section).queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('shows a live 0/320 counter and caps the text at 320 characters', async () => {
    signIn();
    const user = userEvent.setup();
    renderApp(PATH, signedInAuth);

    const box = await screen.findByRole('textbox', { name: 'Leave Your Review' });
    expect(screen.getByText('0/320')).toBeInTheDocument();
    expect(box).toHaveAttribute('maxlength', '320');

    await user.type(box, 'Great read');
    expect(screen.getByText('10/320')).toBeInTheDocument();
  });

  it('requires a rating and some text before it calls the API', async () => {
    signIn();
    const user = userEvent.setup();
    renderApp(PATH, signedInAuth);

    await user.click(await screen.findByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('Write your review.')).toBeInTheDocument();
    expect(screen.getByText('Choose a rating from 1 to 5.')).toBeInTheDocument();
    expect(store.reviews['joy-of-minimalism']).toHaveLength(1);
  });

  it('posts a review, shows it in the list and resets the form', async () => {
    signIn();
    const user = userEvent.setup();
    renderApp(PATH, signedInAuth);

    await user.type(
      await screen.findByRole('textbox', { name: 'Leave Your Review' }),
      'A calm, useful book.',
    );
    chooseRating('4 Stars');
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('A calm, useful book.', { selector: 'p' })).toBeInTheDocument();
    expect(await screen.findByText('Thanks, your review was posted.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Leave Your Review' })).toHaveValue('');
    expect(screen.getByText('0/320')).toBeInTheDocument();
    expect(store.reviews['joy-of-minimalism'][0]).toMatchObject({
      rating: 4,
      text: 'A calm, useful book.',
      userName: 'Asha Rao',
    });
  });

  it('maps server field errors onto the form', async () => {
    signIn();
    server.use(
      rest.post(`${BASE}/books/joy-of-minimalism/reviews`, () =>
        HttpResponse.json(
          {
            code: 'VALIDATION_FAILED',
            fieldErrors: [{ field: 'text', message: 'Please keep it civil.' }],
          },
          { status: 422 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderApp(PATH, signedInAuth);

    await user.type(await screen.findByRole('textbox', { name: 'Leave Your Review' }), 'rude text');
    chooseRating('1 Star');
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('Please keep it civil.')).toBeInTheDocument();
    // The text stays so the user can edit it.
    expect(screen.getByRole('textbox', { name: 'Leave Your Review' })).toHaveValue('rude text');
  });

  it('shows a generic message when posting fails for another reason', async () => {
    signIn();
    server.use(
      rest.post(`${BASE}/books/joy-of-minimalism/reviews`, () =>
        HttpResponse.json({ message: 'db' }, { status: 500 }),
      ),
    );
    const user = userEvent.setup();
    renderApp(PATH, signedInAuth);

    await user.type(await screen.findByRole('textbox', { name: 'Leave Your Review' }), 'Nice');
    chooseRating('5 Stars');
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    const alerts = await screen.findAllByRole('alert');
    expect(
      alerts.some((alert) => alert.textContent?.includes('Something went wrong on our side.')),
    ).toBe(true);
    expect(screen.getByRole('textbox', { name: 'Leave Your Review' })).toHaveValue('Nice');
  });

  it('renders review text as plain text', async () => {
    store.reviews['joy-of-minimalism'] = [
      {
        id: 'x',
        userName: '<b>Eve</b>',
        rating: 3,
        text: '<img src=x onerror=alert(1)>',
        createdAt: '2025-06-30T10:00:00.000Z',
      },
    ];
    renderApp(PATH);
    expect(await screen.findByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '<b>Eve</b>' })).toBeInTheDocument();
    expect(document.querySelector('img[src="x"]')).toBeNull();
  });
});
