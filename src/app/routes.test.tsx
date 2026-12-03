import { screen } from '@testing-library/react';
import { guestAuth, renderApp, signedInAuth } from '@/test/renderApp';

describe('routing', () => {
  it('renders public routes for guests', async () => {
    renderApp('/books/joy-of-minimalism');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Joy of Minimalism' }),
    ).toBeInTheDocument();
  });

  it('renders the category route with the category name', async () => {
    renderApp('/category/mystery');
    expect(await screen.findByRole('heading', { name: 'Mystery' })).toBeInTheDocument();
  });

  it.each(['/checkout', '/checkout/payment', '/orders', '/orders/9', '/wishlist', '/writers'])(
    'redirects a guest from protected route %s to /login',
    async (path) => {
      const { router } = renderApp(path, guestAuth);
      expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
      expect(router.state.location.pathname).toBe('/login');
    },
  );

  it('lets a signed-in user open protected routes', async () => {
    renderApp('/orders', signedInAuth);
    expect(await screen.findByRole('heading', { name: 'My Orders' })).toBeInTheDocument();
  });

  it('redirects a signed-in user away from /login', async () => {
    const { router } = renderApp('/login', signedInAuth);
    expect(await screen.findByRole('heading', { name: 'Catalogue' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('redirects /cart to /checkout (then to /login for a guest)', async () => {
    const { router } = renderApp('/cart');
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });

  it('shows the not-found page for unknown paths', async () => {
    renderApp('/does-not-exist');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});
