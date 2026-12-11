import { queryOptions } from '@tanstack/react-query';

import { fetchCamera, fetchCameras } from './cameras.apis';
import { cameraKeys } from './cameras.keys';

/** GET /api/gear/cameras */
export const camerasQuery = queryOptions({
  queryKey: cameraKeys.all,
  queryFn: ({ signal }) => fetchCameras(signal),
});

/** GET /api/gear/cameras/{id} */
export const cameraQuery = (id: string) =>
  queryOptions({
    queryKey: cameraKeys.detail(id),
    queryFn: ({ signal }) => fetchCamera(id, signal),
    // A check must always reach the api.
    staleTime: 0,
  });
