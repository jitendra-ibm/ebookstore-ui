import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { meApi } from '@/api/endpoints';
import { queryKeys } from '@/api/queryKeys';

export function useWriters(enabled = true) {
  return useQuery({
    queryKey: queryKeys.writers,
    queryFn: ({ signal }) => meApi.writers(signal),
    enabled,
    select: (data) => data.items,
  });
}

export function useToggleWriter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ authorId, following }: { authorId: string; following: boolean }) =>
      following ? meApi.unfollowWriter(authorId) : meApi.followWriter(authorId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.writers }),
  });
}
