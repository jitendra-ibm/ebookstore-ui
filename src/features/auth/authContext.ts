import { createContext } from 'react';
import type { LoginRequest, RegisterRequest } from '@/api/types';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface AuthContextValue {
  status: 'loading' | 'guest' | 'authenticated';
  user: AuthUser | null;
  /** Rejects with the ApiError on failure so the form can show a message. */
  login: (credentials: LoginRequest) => Promise<void>;
  /** Rejects with the ApiError on failure; field errors are on `error.fieldErrors`. */
  register: (details: RegisterRequest) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
