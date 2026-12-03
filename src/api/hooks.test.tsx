import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { HttpResponse, http as rest } from 'msw';
import { isApiError } from '@/api/ApiError';
import { authApi } from '@/api/endpoints';
import { createQueryClient, setGlobalErrorReporter } from '@/api/queryClient';
import { useAddToCart, useCartQuery, useSetCartQuantity } from '@/features/cart/hooks';
import { useBookSections, useBooks } from '@/features/catalogue/hooks';
import { server } from '@/mocks/server';

const BASE = 'http://127.0.0.1:8080/api/v1';

function wrapper() {
  const client = createQueryClient();
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
}

afterEach(() => setGlobalErrorReporter(null));

describe('catalogue hooks', () => {
  it('loads the landing sections', async () => {
    const { result } = renderHook(() => useBookSections(), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.recommended).toHaveLength(3);
  });

  it('refetches when the query changes and keeps the previous page while loading', async () => {
    const { result, rerender } = renderHook(({ q }) => useBooks({ q }), {
      wrapper: wrapper(),
      initialProps: { q: 'art of' },
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.items.map((b) => b.id)).toEqual(['art-of-focus', 'art-of-learning']);

    rerender({ q: 'kitten' });
    expect(result.current.data?.items.length).toBeGreaterThan(0); // previous data, not undefined
    await waitFor(() => expect(result.current.data?.items.map((b) => b.id)).toEqual(['lost-kitten']));
  });
});

describe('cart hooks', () => {
  it('does not fetch while disabled', () => {
    const { result } = renderHook(() => useCartQuery(false), { wrapper: wrapper() });
    expect(result.current.fetchStatus).toBe('idle');
  });

  it('writes the server-computed cart into the cache after each mutation', async () => {
    await authApi.login({ email: 'asha@example.com', password: 'correct-horse' });
    const { result } = renderHook(
      () => ({ cart: useCartQuery(), add: useAddToCart(), setQty: useSetCartQuantity() }),
      { wrapper: wrapper() },
    );
    await waitFor(() => expect(result.current.cart.isSuccess).toBe(true));
    expect(result.current.cart.data?.itemCount).toBe(0);

    result.current.add.mutate({ bookId: 'joy-of-minimalism' });
    await waitFor(() => expect(result.current.cart.data?.itemCount).toBe(1));

    result.current.setQty.mutate({ bookId: 'joy-of-minimalism', quantity: 3 });
    await waitFor(() => expect(result.current.cart.data?.itemCount).toBe(3));
    expect(result.current.cart.data?.subtotal.amount).toBe(44700);
  });
});

describe('query client error policy', () => {
  it('does not retry a 4xx error', async () => {
    let calls = 0;
    server.use(
      rest.get(`${BASE}/books/sections`, () => {
        calls += 1;
        return HttpResponse.json({}, { status: 404 });
      }),
    );
    const { result } = renderHook(() => useBookSections(), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(calls).toBe(1);
  });

  it('retries a transient 5xx error once', async () => {
    let calls = 0;
    server.use(
      rest.get(`${BASE}/books/sections`, () => {
        calls += 1;
        return HttpResponse.json({}, { status: 503 });
      }),
    );
    const { result } = renderHook(() => useBookSections(), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.isError).toBe(true), { timeout: 5000 });
    expect(calls).toBe(2);
  });

  // Each case uses its own hook instance, and waits inside waitFor so state updates stay inside act().
  async function failingAddToCart(variables: { bookId: string; quantity?: number }) {
    const { result } = renderHook(() => useAddToCart(), { wrapper: wrapper() });
    result.current.mutate(variables);
    await waitFor(() => expect(result.current.isError).toBe(true));
    return result.current.error;
  }

  it('reports a failed mutation with its generic message', async () => {
    const reporter = vi.fn();
    setGlobalErrorReporter(reporter);
    await authApi.login({ email: 'asha@example.com', password: 'correct-horse' });

    await failingAddToCart({ bookId: 'nope' });
    expect(reporter).toHaveBeenCalledWith('We could not find what you were looking for.');
  });

  it('leaves field errors to the form instead of reporting them globally', async () => {
    const reporter = vi.fn();
    setGlobalErrorReporter(reporter);
    await authApi.login({ email: 'asha@example.com', password: 'correct-horse' });

    const error = await failingAddToCart({ bookId: 'lost-kitten', quantity: 99 });
    expect(isApiError(error) && error.fieldErrors).toHaveLength(1);
    expect(reporter).not.toHaveBeenCalled();
  });

  it('leaves a 401 to the global handler instead of reporting it', async () => {
    const reporter = vi.fn();
    setGlobalErrorReporter(reporter);

    const error = await failingAddToCart({ bookId: 'lost-kitten' }); // not logged in
    expect(isApiError(error) && error.status).toBe(401);
    expect(reporter).not.toHaveBeenCalled();
  });
});
