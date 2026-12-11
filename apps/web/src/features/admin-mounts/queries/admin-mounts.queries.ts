import {
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import type {
  AdminMount,
  CreateMountBody,
  UpdateMountBody,
} from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

export type { AdminMount } from '@roll-bound/contracts';

const MOUNTS_PATH = '/api/admin/mounts';
const mountPath = (id: string) => `${MOUNTS_PATH}/${encodeURIComponent(id)}`;

const mountKeys = {
  all: ['admin-mounts'] as const,
  detail: (id: string) => ['admin-mounts', id] as const,
};

export const adminMountsQuery = queryOptions({
  queryKey: mountKeys.all,
  queryFn: ({ signal }) => apiRequest<AdminMount[]>(MOUNTS_PATH, { signal }),
});

export const adminMountQuery = (id: string) =>
  queryOptions({
    queryKey: mountKeys.detail(id),
    queryFn: ({ signal }) => apiRequest<AdminMount>(mountPath(id), { signal }),
    // A check must always reach the api.
    staleTime: 0,
  });

// onSettled, not onSuccess: after a lost response the write may still have been
// saved, so the lists are read again either way. The photographers' list is
// dropped too, so the next form to open asks for the new one.
function useRefetchMounts() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: mountKeys.all }),
      // The key of mountsQuery in features/gear/mounts: features don't import each other.
      queryClient.invalidateQueries({ queryKey: ['mounts'] }),
    ]);
}

export function useCreateMountMutation() {
  const onSettled = useRefetchMounts();
  return useMutation({
    mutationFn: (body: CreateMountBody) =>
      apiRequest<AdminMount>(MOUNTS_PATH, { method: 'POST', body }),
    onSettled,
  });
}

export function useUpdateMountMutation() {
  const onSettled = useRefetchMounts();
  return useMutation({
    mutationFn: ({ id, ...body }: UpdateMountBody & { id: string }) =>
      apiRequest<AdminMount>(mountPath(id), { method: 'PUT', body }),
    onSettled,
  });
}

export function useDeleteMountMutation() {
  const onSettled = useRefetchMounts();
  return useMutation({
    mutationFn: ({ id, version }: { id: string; version: number }) =>
      apiRequest<{ id: string }>(
        `${mountPath(id)}?expectedVersion=${version}`,
        {
          method: 'DELETE',
        }
      ),
    onSettled,
  });
}
