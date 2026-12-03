import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http as rest } from 'msw';
import { server } from '@/mocks/server';
import { renderAppWithRealAuth } from '@/test/renderApp';

const BASE = 'http://127.0.0.1:8080/api/v1';

async function fillLogin(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText(/e-mail/i), email);
  await user.type(screen.getByLabelText(/^password/i), password);
  await user.click(screen.getByRole('button', { name: 'Log in' }));
  return user;
}

describe('session on load', () => {
  it('treats a 401 from /auth/me as a guest and keeps public pages usable', async () => {
    const { router } = renderAppWithRealAuth('/');
    expect(await screen.findByRole('heading', { name: 'Catalogue' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('sends a guest from a protected page to /login and remembers where they were going', async () => {
    const { router } = renderAppWithRealAuth('/orders');
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.state).toMatchObject({ from: { pathname: '/orders' } });
  });

  it('restores an existing session (survives reload)', async () => {
    server.use(
      rest.get(`${BASE}/auth/me`, () =>
        HttpResponse.json({ user: { id: 'user-1', name: 'Asha Rao', email: 'asha@example.com' } }),
      ),
    );
    renderAppWithRealAuth('/orders');
    expect(await screen.findByRole('heading', { name: 'My Orders' })).toBeInTheDocument();
  });
});

describe('login', () => {
  it('validates before calling the API', async () => {
    renderAppWithRealAuth('/login');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Enter your e-mail address.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
  });

  it('logs in and returns to the page the user was trying to open', async () => {
    const { router } = renderAppWithRealAuth({
      pathname: '/login',
      state: { from: { pathname: '/orders', search: '', hash: '' } },
    });
    await fillLogin('asha@example.com', 'correct-horse');

    expect(await screen.findByRole('heading', { name: 'My Orders' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/orders');
  });

  it('goes to the home page when there is no original page', async () => {
    const { router } = renderAppWithRealAuth('/login');
    await fillLogin('asha@example.com', 'correct-horse');

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('ignores an unsafe redirect target after login', async () => {
    const { router } = renderAppWithRealAuth({ pathname: '/login', state: { from: '//evil.example' } });
    await fillLogin('asha@example.com', 'correct-horse');

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('shows one generic message for bad credentials and keeps the user on the page', async () => {
    const { router } = renderAppWithRealAuth('/login');
    await fillLogin('asha@example.com', 'short');

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail or password is incorrect.');
    expect(router.state.location.pathname).toBe('/login');
  });

  it('shows a generic message when the server fails and never echoes server text', async () => {
    server.use(
      rest.post(`${BASE}/auth/login`, () =>
        HttpResponse.json({ code: 'BOOM', message: 'SQL error at db-7 stack trace' }, { status: 500 }),
      ),
    );
    renderAppWithRealAuth('/login');
    await fillLogin('asha@example.com', 'correct-horse');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Something went wrong on our side. Please try again.');
    expect(alert).not.toHaveTextContent('SQL');
  });

  it('does not write credentials to the console', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );
    renderAppWithRealAuth('/login');
    await fillLogin('asha@example.com', 'correct-horse');
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Log in' })).not.toBeInTheDocument());

    const logged = spies.flatMap((spy) => spy.mock.calls).flat().map(String).join(' ');
    expect(logged).not.toContain('correct-horse');
    spies.forEach((spy) => spy.mockRestore());
  });
});

describe('register', () => {
  async function fillRegister(overrides: Partial<Record<'name' | 'email' | 'password' | 'confirm', string>> = {}) {
    const user = userEvent.setup();
    const values = {
      name: 'Asha Rao',
      email: 'asha@example.com',
      password: 'correct-horse',
      confirm: 'correct-horse',
      ...overrides,
    };
    await user.type(await screen.findByLabelText(/^name/i), values.name);
    await user.type(screen.getByLabelText(/e-mail/i), values.email);
    await user.type(screen.getByLabelText(/^password/i), values.password);
    await user.type(screen.getByLabelText(/confirm password/i), values.confirm);
    await user.click(screen.getByRole('button', { name: 'Register' }));
  }

  it('creates the account, signs the user in and goes home', async () => {
    const { router } = renderAppWithRealAuth('/register');
    await fillRegister();

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('rejects mismatching passwords on the client', async () => {
    const { router } = renderAppWithRealAuth('/register');
    await fillRegister({ confirm: 'different-pass' });

    expect(await screen.findByText('Passwords do not match.')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/register');
  });

  it('rejects a short password on the client', async () => {
    renderAppWithRealAuth('/register');
    await fillRegister({ password: 'short', confirm: 'short' });

    expect(await screen.findByText('Use at least 8 characters.', { selector: 'p.Mui-error' })).toBeInTheDocument();
  });

  it('maps server field errors onto the matching fields', async () => {
    server.use(
      rest.post(`${BASE}/auth/register`, () =>
        HttpResponse.json(
          { code: 'VALIDATION_FAILED', fieldErrors: [{ field: 'email', message: 'E-mail already registered.' }] },
          { status: 422 },
        ),
      ),
    );
    const { router } = renderAppWithRealAuth('/register');
    await fillRegister();

    expect(await screen.findByText('E-mail already registered.')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/register');
  });
});

describe('logout and session expiry', () => {
  async function signIn() {
    const view = renderAppWithRealAuth('/login');
    await fillLogin('asha@example.com', 'correct-horse');
    await waitFor(() => expect(view.router.state.location.pathname).toBe('/'));
    return view;
  }

  it('logs out from the account menu and protects pages again', async () => {
    const { router } = await signIn();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Account menu' }));
    expect(await screen.findByText('asha@example.com')).toBeInTheDocument();
    await user.click(screen.getByRole('menuitem', { name: 'Log out' }));

    await user.click(await screen.findByRole('button', { name: 'Account menu' }));
    expect(await screen.findByRole('menuitem', { name: 'Log in' })).toBeInTheDocument();
    // An open menu is modal and hides the page from role queries.
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());

    await act(() => router.navigate('/orders'));
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it('still clears the session locally if the logout request fails', async () => {
    server.use(rest.post(`${BASE}/auth/logout`, () => HttpResponse.error()));
    await signIn();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Account menu' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Log out' }));

    await user.click(await screen.findByRole('button', { name: 'Account menu' }));
    expect(await screen.findByRole('menuitem', { name: 'Log in' })).toBeInTheDocument();
  });
});
