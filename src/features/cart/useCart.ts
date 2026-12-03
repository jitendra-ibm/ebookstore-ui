import { useAuth } from '@/features/auth/useAuth';
import { useCartQuery } from '@/features/cart/hooks';

/**
 * The signed-in user's server cart. Guests have no cart (the API answers 401), so nothing is fetched for them.
 * The cache is the single source of truth: every cart mutation writes the returned cart into it.
 */
export function useCart() {
  const { status } = useAuth();
  const query = useCartQuery(status === 'authenticated');

  return {
    cart: query.data,
    itemCount: query.data?.itemCount ?? 0,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
