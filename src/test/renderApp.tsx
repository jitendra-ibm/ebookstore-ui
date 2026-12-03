import type { ReactNode } from 'react';
import { render } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { QueryProvider } from '@/app/QueryProvider';
import { routes } from '@/app/routes';
import { NotificationProvider } from '@/components/feedback/NotificationProvider';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { AuthContext, type AuthContextValue } from '@/features/auth/authContext';
import { ThemeModeProvider } from '@/theme/ThemeModeProvider';

const noAsync = () => Promise.resolve();

export const guestAuth: AuthContextValue = {
  status: 'guest',
  user: null,
  login: noAsync,
  register: noAsync,
  logout: () => undefined,
};

export const signedInAuth: AuthContextValue = {
  status: 'authenticated',
  user: { id: 'u1', name: 'Asha Rao', email: 'asha@example.com' },
  login: noAsync,
  register: noAsync,
  logout: () => undefined,
};

/** Renders the routes with a fixed auth value (no /auth/me call). Pages that fetch data are served by MSW. */
export function renderApp(
  path: string | { pathname: string; search?: string; state?: unknown },
  auth: AuthContextValue = guestAuth,
) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const wrap = (children: ReactNode) => (
    <ThemeModeProvider>
      <NotificationProvider>
        <QueryProvider>
          <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>
        </QueryProvider>
      </NotificationProvider>
    </ThemeModeProvider>
  );
  return { router, ...render(wrap(<RouterProvider router={router} />)) };
}

/** Renders the full provider stack (real AuthProvider + query client); the API is served by MSW. */
export function renderAppWithRealAuth(path: string | { pathname: string; state?: unknown }) {
  const initialEntry = typeof path === 'string' ? path : path;
  const router = createMemoryRouter(routes, { initialEntries: [initialEntry] });
  return {
    router,
    ...render(
      <ThemeModeProvider>
        <NotificationProvider>
          <QueryProvider>
            <AuthProvider>
              <RouterProvider router={router} />
            </AuthProvider>
          </QueryProvider>
        </NotificationProvider>
      </ThemeModeProvider>,
    ),
  };
}
