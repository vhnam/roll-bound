import { useMutation, useQueryClient } from '@tanstack/react-query';

import { type GearWrites } from '#/features/gear/common';

import {
  type Camera,
  createCamera,
  deleteCamera,
  updateCamera,
} from './cameras.apis';
import { cameraKeys } from './cameras.keys';
import { cameraQuery } from './cameras.queries';

// onSettled, not onSuccess: after a lost response the write may still have been
// saved, so the list is read again either way. Mutations never retry (QueryProvider).

function useRefetchCameras() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: cameraKeys.all });
}

export function useCreateCameraMutation() {
  const onSettled = useRefetchCameras();
  return useMutation({ mutationFn: createCamera, onSettled });
}

export function useUpdateCameraMutation() {
  const onSettled = useRefetchCameras();
  return useMutation({ mutationFn: updateCamera, onSettled });
}

export function useDeleteCameraMutation() {
  const onSettled = useRefetchCameras();
  return useMutation({ mutationFn: deleteCamera, onSettled });
}

/** The api calls of the shared gear hooks (row actions, delete), for cameras. */
export function useCameraWrites(): GearWrites<Camera> {
  const queryClient = useQueryClient();
  const { mutateAsync: update } = useUpdateCameraMutation();
  const { mutateAsync: remove } = useDeleteCameraMutation();
  return {
    fetchLatest: (id) => queryClient.fetchQuery(cameraQuery(id)),
    update,
    remove,
  };
}
