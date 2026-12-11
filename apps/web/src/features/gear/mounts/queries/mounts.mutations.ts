import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createMount, deleteMount, updateMount } from './mounts.apis';
import { mountKeys } from './mounts.keys';

// onSettled, not onSuccess: after a lost response the write may still have been
// saved, so the lists are read again either way. The key covers the photographers'
// list too, so the next form to open asks for the new one. Mutations never retry
// (QueryProvider).

function useRefetchMounts() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: mountKeys.all });
}

export function useCreateMountMutation() {
  const onSettled = useRefetchMounts();
  return useMutation({ mutationFn: createMount, onSettled });
}

export function useUpdateMountMutation() {
  const onSettled = useRefetchMounts();
  return useMutation({ mutationFn: updateMount, onSettled });
}

export function useDeleteMountMutation() {
  const onSettled = useRefetchMounts();
  return useMutation({ mutationFn: deleteMount, onSettled });
}
