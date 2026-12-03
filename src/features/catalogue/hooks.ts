import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { catalogueApi, meApi } from '@/api/endpoints';
import { queryKeys } from '@/api/queryKeys';
import type { BookQuery } from '@/api/types';

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: ({ signal }) => catalogueApi.categories(signal),
    staleTime: 5 * 60_000,
    select: (data) => data.items,
  });
}

export function useBooks(query: BookQuery) {
  return useQuery({
    queryKey: queryKeys.books.list(query),
    queryFn: ({ signal }) => catalogueApi.books(query, signal),
    placeholderData: keepPreviousData,
  });
}

export function useBookSections() {
  return useQuery({
    queryKey: queryKeys.books.sections,
    queryFn: ({ signal }) => catalogueApi.sections(signal),
  });
}

export function useBookFilters() {
  return useQuery({
    queryKey: queryKeys.books.filters,
    queryFn: ({ signal }) => catalogueApi.filters(signal),
    staleTime: 5 * 60_000,
  });
}

export function useRecommendations(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.recommendations,
    queryFn: ({ signal }) => meApi.recommendations(signal),
    enabled,
    select: (data) => data.items,
  });
}
