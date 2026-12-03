/// <reference types="vite/client" />

const DEFAULT_BASE_URL = '/api/v1';

/**
 * API base URL. Must be HTTPS in production; plain http is accepted only for loopback hosts
 * (local development). Anything else falls back to the same-origin default.
 */
export function resolveApiBaseUrl(raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) return DEFAULT_BASE_URL;

  if (value.startsWith('/')) return value.replace(/\/+$/, '');

  try {
    const url = new URL(value);
    const isLoopback = url.hostname === '127.0.0.1' || url.hostname === 'localhost';
    if (url.protocol === 'https:' || (url.protocol === 'http:' && isLoopback)) {
      return value.replace(/\/+$/, '');
    }
  } catch {
    // fall through to the default
  }
  return DEFAULT_BASE_URL;
}

export const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

/** Every request must finish within this time. No infinite waits. */
export const REQUEST_TIMEOUT_MS = 15_000;
