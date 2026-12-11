import { useMutation, useQueryClient } from '@tanstack/react-query';

import { type GearWrites } from '@/features/gear/common';

import { createLens, deleteLens, type Lens, updateLens } from './lenses.apis';
import { lensKeys } from './lenses.keys';
import { lensQuery } from './lenses.queries';

// onSettled, not onSuccess: after a lost response the write may still have been
// saved, so the list is read again either way. Mutations never retry (QueryProvider).

function useRefetchLenses() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: lensKeys.all });
}

export function useCreateLensMutation() {
  const onSettled = useRefetchLenses();
  return useMutation({ mutationFn: createLens, onSettled });
}

export function useUpdateLensMutation() {
  const onSettled = useRefetchLenses();
  return useMutation({ mutationFn: updateLens, onSettled });
}

export function useDeleteLensMutation() {
  const onSettled = useRefetchLenses();
  return useMutation({ mutationFn: deleteLens, onSettled });
}

/** The api calls of the shared gear hooks (row actions, delete), for lenses. */
export function useLensWrites(): GearWrites<Lens> {
  const queryClient = useQueryClient();
  const { mutateAsync: update } = useUpdateLensMutation();
  const { mutateAsync: remove } = useDeleteLensMutation();
  return {
    fetchLatest: (id) => queryClient.fetchQuery(lensQuery(id)),
    update,
    remove,
  };
}
