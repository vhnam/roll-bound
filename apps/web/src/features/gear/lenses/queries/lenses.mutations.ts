import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createLens, deleteLens, updateLens } from './lenses.apis';
import { lensKeys } from './lenses.keys';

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
