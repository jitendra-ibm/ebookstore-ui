import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '@/test/renderApp';

// jsdom has no matchMedia, so MUI would treat every viewport as mobile (drawer closed).
// Report a desktop viewport (min-width queries match) or a phone, as the test needs.
function mockViewport(desktop: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: desktop && query.includes('min-width'),
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}

describe('layout shell', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockViewport(true);
  });

  it('shows the primary navigation, cart and the category list from the API', async () => {
    renderApp('/');
    expect(await screen.findByRole('link', { name: 'My Orders' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My Wishlist' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My Writers' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Cart/ })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Romance' })).toHaveAttribute(
      'href',
      '/category/romance',
    );
  });

  it('has a skip link as the first tab stop, pointing at the main landmark', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await screen.findByRole('link', { name: 'My Orders' });
    await user.tab();

    const skip = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skip).toHaveFocus();
    expect(skip).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
  });

  it('toggles between dark and light theme and remembers the choice', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Account menu' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Switch to light theme' }));

    expect(window.localStorage.getItem('bookworm.themeMode')).toBe('light');

    await user.click(screen.getByRole('button', { name: 'Account menu' }));
    expect(
      await screen.findByRole('menuitem', { name: 'Switch to dark theme' }),
    ).toBeInTheDocument();
  });

  it('offers Log in and Register to guests', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Account menu' }));
    expect(await screen.findByRole('menuitem', { name: 'Log in' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Register' })).toBeInTheDocument();
  });
});

describe('category sidebar on desktop (slides 04 to 08)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockViewport(true);
  });

  it('is open on the catalogue page', async () => {
    renderApp('/');
    expect(await screen.findByRole('link', { name: 'Romance' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Toggle categories' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('is closed on a book page so the content uses the full width, and the menu button opens it', async () => {
    const user = userEvent.setup();
    renderApp('/books/joy-of-minimalism');

    const toggle = await screen.findByRole('button', { name: 'Toggle categories' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'Romance' })).not.toBeInTheDocument();

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(await screen.findByRole('link', { name: 'Romance' })).toBeVisible();
  });

  it('can be collapsed on the catalogue page with the menu button', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Toggle categories' }));

    expect(screen.getByRole('button', { name: 'Toggle categories' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });
});

describe('layout shell on a phone', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockViewport(false);
  });

  it('starts with the drawer closed and opens it from the menu button', async () => {
    const user = userEvent.setup();
    renderApp('/');

    const toggle = await screen.findByRole('button', { name: 'Toggle categories' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('navigation', { name: 'Book categories' })).not.toBeInTheDocument();

    await user.click(toggle);

    expect(await screen.findByRole('navigation', { name: 'Book categories' })).toBeInTheDocument();
    // The open modal drawer hides the header from the accessibility tree.
    expect(screen.getByRole('button', { name: 'Toggle categories', hidden: true })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('offers My Orders, My Wishlist and My Writers in the drawer, because the header hides them', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Toggle categories' }));

    const pages = await screen.findByRole('navigation', { name: 'Account pages' });
    expect(within(pages).getByRole('link', { name: 'My Orders' })).toHaveAttribute(
      'href',
      '/orders',
    );
    expect(within(pages).getByRole('link', { name: 'My Wishlist' })).toHaveAttribute(
      'href',
      '/wishlist',
    );
    expect(within(pages).getByRole('link', { name: 'My Writers' })).toHaveAttribute(
      'href',
      '/writers',
    );
  });

  it('closes the drawer after a link is chosen', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Toggle categories' }));
    await user.click(await screen.findByRole('link', { name: 'Romance' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/category/romance'));
    await waitFor(() =>
      expect(screen.queryByRole('navigation', { name: 'Book categories' })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('button', { name: 'Toggle categories' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('does not repeat the account links in the desktop drawer', async () => {
    mockViewport(true);
    renderApp('/');

    await screen.findByRole('link', { name: 'Romance' });
    expect(screen.queryByRole('navigation', { name: 'Account pages' })).not.toBeInTheDocument();
  });
});
