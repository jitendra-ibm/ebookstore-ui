import { HttpResponse, http as rest } from 'msw';
import { ApiError, isApiError } from '@/api/ApiError';
import { resolveApiBaseUrl } from '@/api/config';
import { buildUrl, http, setUnauthorizedHandler } from '@/api/httpClient';
import { server } from '@/mocks/server';

const BASE = 'http://127.0.0.1:8080/api/v1';

afterEach(() => {
  setUnauthorizedHandler(null);
  document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
});

describe('resolveApiBaseUrl', () => {
  it('uses the same-origin default when unset', () => {
    expect(resolveApiBaseUrl(undefined)).toBe('/api/v1');
    expect(resolveApiBaseUrl('  ')).toBe('/api/v1');
  });

  it('accepts https URLs and relative paths, trimming trailing slashes', () => {
    expect(resolveApiBaseUrl('https://api.example.com/v1/')).toBe('https://api.example.com/v1');
    expect(resolveApiBaseUrl('/api/v2/')).toBe('/api/v2');
  });

  it('accepts plain http only for loopback hosts', () => {
    expect(resolveApiBaseUrl('http://127.0.0.1:8080/api')).toBe('http://127.0.0.1:8080/api');
    expect(resolveApiBaseUrl('http://localhost:8080/api')).toBe('http://localhost:8080/api');
  });

  it('rejects insecure remote http and malformed values', () => {
    expect(resolveApiBaseUrl('http://api.example.com/v1')).toBe('/api/v1');
    expect(resolveApiBaseUrl('ftp://example.com')).toBe('/api/v1');
    expect(resolveApiBaseUrl('not a url')).toBe('/api/v1');
  });
});

describe('buildUrl', () => {
  it('omits empty query values and encodes the rest', () => {
    const url = buildUrl('/books', { q: 'art of focus', page: 2, language: undefined, format: '', x: null });
    expect(url).toBe(`${BASE}/books?q=art+of+focus&page=2`);
  });

  it('returns the bare URL when there is no query', () => {
    expect(buildUrl('/categories')).toBe(`${BASE}/categories`);
  });
});

describe('http client', () => {
  it('parses a JSON success body and sends credentials and a timeout signal', async () => {
    // MSW rebuilds the request and reports its own credentials mode, so assert on the real fetch call.
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    server.use(rest.get(`${BASE}/ping`, () => HttpResponse.json({ ok: true })));

    await expect(http.get<{ ok: boolean }>('/ping')).resolves.toEqual({ ok: true });

    const init = fetchSpy.mock.calls[0][1];
    expect(init?.credentials).toBe('include');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    fetchSpy.mockRestore();
  });

  it('returns undefined for 204 No Content', async () => {
    server.use(rest.post(`${BASE}/ping`, () => new HttpResponse(null, { status: 204 })));
    await expect(http.post<void>('/ping')).resolves.toBeUndefined();
  });

  it('maps an error response to an ApiError with a generic message, never the server text', async () => {
    server.use(
      rest.get(`${BASE}/boom`, () =>
        HttpResponse.json(
          { code: 'DB_DOWN', message: 'SQLSTATE[08006] connection to 10.0.0.5 failed', stack: 'at secret.js:1' },
          { status: 500 },
        ),
      ),
    );
    const error = await http.get('/boom').catch((e: unknown) => e);
    expect(isApiError(error)).toBe(true);
    const apiError = error as ApiError;
    expect(apiError.status).toBe(500);
    expect(apiError.code).toBe('DB_DOWN');
    expect(apiError.message).toBe('Something went wrong on our side. Please try again.');
    expect(apiError.message).not.toContain('SQLSTATE');
  });

  it('keeps well-formed field errors and ignores malformed ones', async () => {
    server.use(
      rest.post(`${BASE}/form`, () =>
        HttpResponse.json(
          { code: 'VALIDATION_FAILED', message: 'x', fieldErrors: [{ field: 'email', message: 'Bad e-mail' }] },
          { status: 422 },
        ),
      ),
      rest.post(`${BASE}/form-bad`, () =>
        HttpResponse.json({ code: 'VALIDATION_FAILED', fieldErrors: [{ nope: 1 }] }, { status: 422 }),
      ),
    );
    const good = (await http.post('/form', {}).catch((e: unknown) => e)) as ApiError;
    expect(good.fieldErrors).toEqual([{ field: 'email', message: 'Bad e-mail' }]);
    expect(good.message).toBe('Please check the highlighted fields.');

    const bad = (await http.post('/form-bad', {}).catch((e: unknown) => e)) as ApiError;
    expect(bad.fieldErrors).toEqual([]);
  });

  it('falls back to an HTTP_<status> code for a non-JSON error body', async () => {
    server.use(rest.get(`${BASE}/html`, () => new HttpResponse('<html>oops</html>', { status: 502 })));
    const error = (await http.get('/html').catch((e: unknown) => e)) as ApiError;
    expect(error.code).toBe('HTTP_502');
  });

  it('calls the global handler on 401 and still throws', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    server.use(rest.get(`${BASE}/secret`, () => HttpResponse.json({}, { status: 401 })));

    const error = (await http.get('/secret').catch((e: unknown) => e)) as ApiError;
    expect(error.status).toBe(401);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('skips the global handler on 401 when skipUnauthorizedHandler is set', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    server.use(rest.get(`${BASE}/probe`, () => HttpResponse.json({}, { status: 401 })));

    const error = (await http.get('/probe', { skipUnauthorizedHandler: true }).catch((e: unknown) => e)) as ApiError;
    expect(error.status).toBe(401);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('maps a network failure to a NETWORK_ERROR', async () => {
    server.use(rest.get(`${BASE}/down`, () => HttpResponse.error()));
    const error = (await http.get('/down').catch((e: unknown) => e)) as ApiError;
    expect(error.code).toBe('NETWORK_ERROR');
    expect(error.status).toBe(0);
  });

  it('propagates a caller-initiated abort untouched', async () => {
    server.use(rest.get(`${BASE}/slow`, () => HttpResponse.json({})));
    const controller = new AbortController();
    controller.abort();
    const error = await http.get('/slow', { signal: controller.signal }).catch((e: unknown) => e);
    expect(isApiError(error)).toBe(false);
  });

  it('sends the CSRF header on state-changing requests only', async () => {
    document.cookie = 'XSRF-TOKEN=abc123';
    const seen: Record<string, string | null> = {};
    server.use(
      rest.get(`${BASE}/csrf`, ({ request }) => {
        seen.get = request.headers.get('X-XSRF-TOKEN');
        return HttpResponse.json({});
      }),
      rest.post(`${BASE}/csrf`, ({ request }) => {
        seen.post = request.headers.get('X-XSRF-TOKEN');
        return HttpResponse.json({});
      }),
    );
    await http.get('/csrf');
    await http.post('/csrf', {});
    expect(seen.get).toBeNull();
    expect(seen.post).toBe('abc123');
  });
});
