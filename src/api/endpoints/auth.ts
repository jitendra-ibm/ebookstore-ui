import { http } from '@/api/httpClient';
import type { LoginRequest, RegisterRequest, User } from '@/api/types';

// 401 is an expected answer for the session probe and for wrong credentials,
// so these calls must not trigger the global "session expired" handler.
const EXPECT_401 = { skipUnauthorizedHandler: true } as const;

export const authApi = {
  login: (body: LoginRequest) => http.post<{ user: User }>('/auth/login', body, EXPECT_401),
  register: (body: RegisterRequest) => http.post<{ user: User }>('/auth/register', body, EXPECT_401),
  logout: () => http.post<void>('/auth/logout'),
  me: (signal?: AbortSignal) => http.get<{ user: User }>('/auth/me', { signal, ...EXPECT_401 }),
};
