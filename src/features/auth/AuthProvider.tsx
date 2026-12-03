import { useCallback, useEffect, useMemo, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isApiError } from '@/api/ApiError';
import { setUnauthorizedHandler } from '@/api/httpClient';
import { authApi } from '@/api/endpoints';
import { queryKeys } from '@/api/queryKeys';
import type { User } from '@/api/types';
import { useNotify } from '@/components/feedback/useNotify';
import { AuthContext, type AuthContextValue } from '@/features/auth/authContext';

// Query roots that hold per-user data; they are dropped whenever the session changes.
const USER_SCOPED_ROOTS: ReadonlySet<unknown> = new Set(['me', 'cart', 'orders']);

/** Resolves to the signed-in user, or null for a guest (401 is an expected answer here). */
async function fetchSession(signal: AbortSignal): Promise<User | null> {
  try {
    return (await authApi.me(signal)).user;
  } catch (error) {
    if (isApiError(error) && error.status === 401) return null;
    throw error;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const notify = useNotify();

  const { data, isPending } = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: ({ signal }) => fetchSession(signal),
    // The session only changes through login/logout/401, all of which write this entry directly.
    staleTime: Infinity,
  });

  // Replaces the session and drops user-scoped data (cart, orders, ...) so nothing leaks
  // between accounts. Protected pages redirect guests to /login via ProtectedRoute.
  const setSession = useCallback(
    (user: User | null) => {
      queryClient.removeQueries({ predicate: (query) => USER_SCOPED_ROOTS.has(query.queryKey[0]) });
      queryClient.setQueryData(queryKeys.auth.me, user);
    },
    [queryClient],
  );

  const login = useCallback<AuthContextValue['login']>(
    async (credentials) => {
      const { user } = await authApi.login(credentials);
      setSession(user);
    },
    [setSession],
  );

  const register = useCallback<AuthContextValue['register']>(
    async (details) => {
      const { user } = await authApi.register(details);
      setSession(user);
    },
    [setSession],
  );

  const logout = useCallback(() => {
    // Clear locally even if the request fails: the user asked to leave.
    void authApi.logout().catch(() => undefined);
    setSession(null);
  }, [setSession]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      const wasSignedIn = Boolean(queryClient.getQueryData(queryKeys.auth.me));
      setSession(null);
      if (wasSignedIn) notify('Your session has expired. Please log in again.', 'warning');
    });
    return () => setUnauthorizedHandler(null);
  }, [queryClient, setSession, notify]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status: isPending ? 'loading' : data ? 'authenticated' : 'guest',
      user: data ?? null,
      login,
      register,
      logout,
    }),
    [isPending, data, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
