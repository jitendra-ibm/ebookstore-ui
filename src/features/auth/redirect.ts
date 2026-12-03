const FALLBACK = '/';
const ORIGIN_PROBE = 'http://redirect-check.invalid';
const AUTH_PATHS = ['/login', '/register'];

function isSafeInternalPath(path: string): boolean {
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return false;
  // Control characters (tab, newline, ...) are ignored by some URL parsers and can hide a host.
  if ([...path].some((char) => char.charCodeAt(0) < 32)) return false;
  try {
    return new URL(path, ORIGIN_PROBE).origin === ORIGIN_PROBE;
  } catch {
    return false;
  }
}

/**
 * Reads the post-login destination from `location.state.from` (set by ProtectedRoute).
 * Only same-origin relative paths are accepted, so a crafted link can never cause an open redirect.
 */
export function getSafeRedirect(state: unknown): string {
  const from = (state as { from?: unknown } | null | undefined)?.from;

  let path: string | null = null;
  if (typeof from === 'string') {
    path = from;
  } else if (typeof from === 'object' && from !== null) {
    const { pathname, search, hash } = from as Record<string, unknown>;
    if (typeof pathname === 'string') {
      path = pathname + (typeof search === 'string' ? search : '') + (typeof hash === 'string' ? hash : '');
    }
  }

  if (!path || !isSafeInternalPath(path)) return FALLBACK;

  const pathname = new URL(path, ORIGIN_PROBE).pathname;
  return AUTH_PATHS.includes(pathname) ? FALLBACK : path;
}
