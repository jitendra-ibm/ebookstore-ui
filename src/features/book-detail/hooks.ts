import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { catalogueApi } from '@/api/endpoints';
import { queryKeys } from '@/api/queryKeys';
import type { NewReview } from '@/api/types';

export function useBook(id: string) {
  return useQuery({
    queryKey: queryKeys.books.detail(id),
    queryFn: ({ signal }) => catalogueApi.book(id, signal),
  });
}

export function useRelatedBooks(id: string) {
  return useQuery({
    queryKey: queryKeys.books.related(id),
    queryFn: ({ signal }) => catalogueApi.related(id, signal),
    select: (data) => data.items,
  });
}

export function useAuthor(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.author(id ?? ''),
    queryFn: ({ signal }) => catalogueApi.author(id as string, signal),
    enabled: Boolean(id),
  });
}

export function useReviews(id: string, page = 1) {
  return useQuery({
    queryKey: queryKeys.books.reviews(id, page),
    queryFn: ({ signal }) => catalogueApi.reviews(id, page, 10, signal),
  });
}

export function useAddReview(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (review: NewReview) => catalogueApi.addReview(id, review),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['book', id, 'reviews'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.books.detail(id) });
    },
  });
}
