import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http as rest } from 'msw';
import { server } from '@/mocks/server';
import { store } from '@/mocks/store';
import { renderApp, renderAppWithRealAuth, signedInAuth } from '@/test/renderApp';

const BASE = 'http://127.0.0.1:8080/api/v1';

function mockDesktopViewport() {
  window.matchMedia = ((query: string) => ({
    matches: query.includes('min-width'),
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}

beforeEach(() => {
  window.localStorage.clear();
  mockDesktopViewport();
});

/** Titles of the books currently rendered as cards, in order. */
const titles = () => screen.queryAllByRole('article').map((card) => within(card).getByRole('heading').textContent);

describe('landing page', () => {
  it('shows the three sections from slide 04 with their books', async () => {
    renderApp('/');

    const recommended = await screen.findByRole('region', { name: 'Recommended for You' });
    expect(await within(recommended).findAllByRole('article')).toHaveLength(3);
    expect(within(recommended).getByRole('link', { name: 'The Art of Focus' })).toBeInTheDocument();

    const bestsellers = screen.getByRole('region', { name: 'Bestsellers this Month' });
    expect(within(bestsellers).getByRole('link', { name: 'The Midnight Hour' })).toBeInTheDocument();

    const launches = screen.getByRole('region', { name: 'New Launches' });
    expect(within(launches).getByRole('link', { name: 'Joy of Minimalism' })).toBeInTheDocument();
    expect(within(launches).getByText('₹149')).toBeInTheDocument();
    expect(within(launches).getAllByText('Mon, 21 Jul')).toHaveLength(3);
  });

  it('has one page heading', async () => {
    renderApp('/');
    expect(await screen.findByRole('heading', { level: 1, name: 'Catalogue' })).toBeInTheDocument();
  });

  it('shows skeletons while loading, then the books', async () => {
    renderApp('/');
    expect(await screen.findAllByRole('list', { name: 'Recommended for You' })).not.toHaveLength(0);
    expect(await screen.findByRole('link', { name: 'The Art of Focus' })).toBeInTheDocument();
  });

  it('shows a safe error with a retry when the sections fail to load', async () => {
    server.use(rest.get(`${BASE}/books/sections`, () => HttpResponse.json({ message: 'db down' }, { status: 500 })));
    renderApp('/');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Something went wrong on our side. Please try again.');
    expect(alert).not.toHaveTextContent('db down');

    server.resetHandlers();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('link', { name: 'The Art of Focus' })).toBeInTheDocument();
  });

  it('personalises "Recommended for You" for a signed-in user', async () => {
    store.purchasedBookIds.add('art-of-focus');
    renderApp('/', signedInAuth);

    const recommended = await screen.findByRole('region', { name: 'Recommended for You' });
    // /me/recommendations skips books already bought, so the first book is replaced.
    await waitFor(() => expect(within(recommended).queryByRole('link', { name: 'The Art of Focus' })).not.toBeInTheDocument());
  });
});

describe('category sidebar', () => {
  it('loads categories from the API and highlights the selected one', async () => {
    renderApp('/category/mystery');

    const nav = await screen.findByRole('navigation', { name: 'Book categories' });
    const mystery = await within(nav).findByRole('link', { name: 'Mystery' });
    expect(mystery).toHaveAttribute('href', '/category/mystery');
    expect(mystery).toHaveClass('active');
    expect(within(nav).getByRole('link', { name: 'All' })).toHaveAttribute('href', '/');
  });

  it('shows only books of the selected category', async () => {
    renderApp('/category/mystery');
    expect(await screen.findByRole('heading', { level: 1, name: 'Mystery' })).toBeInTheDocument();
    await waitFor(() => expect(titles()).toEqual(['The Midnight Hour', 'The Vanishing House']));
  });

  it('navigates when a category is clicked', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/');

    await user.click(await screen.findByRole('link', { name: 'Romance' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/category/romance'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Romance' })).toBeInTheDocument();
  });

  it('says so for an unknown category', async () => {
    renderApp('/category/does-not-exist');
    expect(await screen.findByRole('heading', { name: 'Category not found' })).toBeInTheDocument();
  });

  it('shows a message when the category list fails to load, and keeps "All" usable', async () => {
    server.use(rest.get(`${BASE}/categories`, () => HttpResponse.json({}, { status: 500 })));
    renderApp('/');

    expect(await screen.findByText('Categories could not be loaded.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'All' })).toBeInTheDocument();
  });
});

describe('search, filters and sort (all in the URL)', () => {
  it('filters by format from the URL and shows the matching books', async () => {
    renderApp('/?format=HARDCOVER');
    expect(await screen.findByRole('heading', { level: 1, name: 'All books' })).toBeInTheDocument();
    await waitFor(() => expect(titles()).toEqual(['Beneath the Stars', 'The Lost Kitten']));
    expect(screen.getByRole('status')).toHaveTextContent('2 books found');
  });

  it('writes a changed filter to the URL and resets paging', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/?page=2');

    await user.click(await screen.findByRole('combobox', { name: /^Format/ }));
    await user.click(await screen.findByRole('option', { name: 'eBook' }));

    await waitFor(() => expect(router.state.location.search).toBe('?format=EBOOK'));
    await waitFor(() => expect(titles()).toEqual(['The Vanishing House']));
  });

  it('filters by price range using buckets built from the API bounds', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/');

    await user.click(await screen.findByRole('combobox', { name: 'Price Range' }));
    await user.click(await screen.findByRole('option', { name: 'Under ₹200' }));

    await waitFor(() => expect(router.state.location.search).toBe('?maxPrice=19999'));
    await waitFor(() => expect(titles()).toEqual(['Joy of Minimalism', 'The Vanishing House']));
  });

  it('sorts by price, low to high', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/?format=PAPERBACK');

    await user.click(await screen.findByRole('combobox', { name: 'Sort by' }));
    await user.click(await screen.findByRole('option', { name: 'Price: low to high' }));

    await waitFor(() => expect(router.state.location.search).toContain('sort=price-asc'));
    await waitFor(() => expect(titles()[0]).toBe('Joy of Minimalism'));
  });

  it('debounces typing in the search box and then updates the URL once', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/');

    await user.type(await screen.findByRole('searchbox'), 'focus');
    await waitFor(() => expect(router.state.location.search).toBe('?q=focus'));

    expect(await screen.findByRole('heading', { level: 1, name: 'Search results for “focus”' })).toBeInTheDocument();
    await waitFor(() => expect(titles()).toEqual(['The Art of Focus']));
  });

  it('searches immediately on Enter', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/');

    await user.type(await screen.findByRole('searchbox'), 'kitten{Enter}');
    await waitFor(() => expect(router.state.location.search).toBe('?q=kitten'));
  });

  it('shows an empty state with "Clear filters" that resets everything', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/?q=zzzz-no-such-book');

    expect(await screen.findByRole('heading', { name: 'No books found' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));

    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(await screen.findByRole('region', { name: 'Recommended for You' })).toBeInTheDocument();
  });

  it('ignores a malformed URL instead of sending it to the API', async () => {
    let apiQuery = '';
    server.use(
      rest.get(`${BASE}/books`, ({ request }) => {
        apiQuery = new URL(request.url).search;
        return HttpResponse.json({ items: [], page: 1, pageSize: 12, totalItems: 0, totalPages: 1 });
      }),
    );
    renderApp('/?format=PDF&minPrice=-1&page=abc&sort=rating');

    expect(await screen.findByRole('heading', { name: 'No books found' })).toBeInTheDocument();
    expect(apiQuery).toContain('sort=rating');
    expect(apiQuery).not.toContain('PDF');
    expect(apiQuery).not.toContain('minPrice');
    expect(apiQuery).toContain('page=1');
  });

  it('shows a safe error with retry when results fail to load', async () => {
    server.use(rest.get(`${BASE}/books`, () => HttpResponse.json({ message: 'stack trace' }, { status: 500 })));
    renderApp('/?q=focus');

    const alert = await screen.findByRole('alert');
    expect(alert).not.toHaveTextContent('stack trace');
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('renders search text from the URL as plain text', async () => {
    renderApp({ pathname: '/', search: '?q=<img src=x onerror=alert(1)>' });
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Search results for “<img src=x onerror=alert(1)>”');
    expect(document.querySelector('img[src="x"]')).toBeNull();
  });
});

describe('pagination', () => {
  it('shows page controls for a multi-page result and writes the page to the URL', async () => {
    // The mock catalogue has 9 books, so serve three pages with one book each.
    server.use(
      rest.get(`${BASE}/books`, async ({ request }) => {
        const number = Number(new URL(request.url).searchParams.get('page') ?? 1);
        const base = await (await fetch(`${BASE}/books/art-of-focus`)).json();
        return HttpResponse.json({
          items: [{ ...base, id: `p${number}`, title: `Page ${number} book` }],
          page: number,
          pageSize: 12,
          totalItems: 30,
          totalPages: 3,
        });
      }),
    );
    const user = userEvent.setup();
    const { router } = renderApp('/?format=EBOOK');

    expect(await screen.findByRole('link', { name: 'Page 1 book' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Go to page 2' }));

    await waitFor(() => expect(router.state.location.search).toBe('?format=EBOOK&page=2'));
    expect(await screen.findByRole('link', { name: 'Page 2 book' })).toBeInTheDocument();
  });

  it('hides the page controls when everything fits on one page', async () => {
    renderApp('/?format=EBOOK');
    await waitFor(() => expect(titles()).toEqual(['The Vanishing House']));
    expect(screen.queryByRole('navigation', { name: /pagination/i })).not.toBeInTheDocument();
  });
});

describe('publisher view', () => {
  it('lists the books of one publisher', async () => {
    renderApp('/publishers/nightfall-books');
    expect(await screen.findByRole('heading', { level: 1, name: 'Books from this publisher' })).toBeInTheDocument();
    await waitFor(() => expect(titles()).toEqual(['The Midnight Hour', 'The Vanishing House']));
  });
});

describe('Buy In Again', () => {
  it('offers the button only for previously purchased books and adds them to the cart', async () => {
    store.purchasedBookIds.add('joy-of-minimalism');
    const user = userEvent.setup();
    renderAppWithRealAuth('/login');
    await user.type(await screen.findByLabelText(/e-mail/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'correct-horse');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    const launches = await screen.findByRole('region', { name: 'New Launches' });
    const buttons = await within(launches).findAllByRole('button', { name: /again/i });
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveAccessibleName('Buy Joy of Minimalism again');

    await user.click(buttons[0]);
    expect(await screen.findByText('Added "Joy of Minimalism" to your cart.')).toBeInTheDocument();
    expect(store.cart.get('joy-of-minimalism')).toBe(1);
  });

  it('shows no Buy In Again button to a guest', async () => {
    renderApp('/');
    await screen.findByRole('link', { name: 'Joy of Minimalism' });
    expect(screen.queryByRole('button', { name: /again/i })).not.toBeInTheDocument();
  });
});

describe('author page', () => {
  it('shows the bio and the author’s books', async () => {
    renderApp('/authors/arjun-patel');

    expect(await screen.findByRole('heading', { level: 1, name: 'Arjun Patel' })).toBeInTheDocument();
    expect(screen.getByText(/Productivity writer/)).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Books by Arjun Patel' })).toBeInTheDocument();
    await waitFor(() => expect(titles()).toEqual(['The Art of Focus']));
  });

  it('shows "Author not found" for an unknown author', async () => {
    renderApp('/authors/nobody');
    expect(await screen.findByRole('heading', { name: 'Author not found' })).toBeInTheDocument();
  });
});
