import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { meApi } from '@/api/endpoints';
import { queryKeys } from '@/api/queryKeys';

export function useWishlist(enabled = true) {
  return useQuery({
    queryKey: queryKeys.wishlist,
    queryFn: ({ signal }) => meApi.wishlist(signal),
    enabled,
    select: (data) => data.items,
  });
}

export function useToggleWishlist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ bookId, inWishlist }: { bookId: string; inWishlist: boolean }) =>
      inWishlist ? meApi.removeFromWishlist(bookId) : meApi.addToWishlist(bookId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.wishlist }),
  });
}
