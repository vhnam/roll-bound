import { queryOptions } from '@tanstack/react-query';

import type { Camera } from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

/** The one declaration of the camera list; features share it through shared/. */
export const camerasQuery = queryOptions({
  queryKey: ['gear', 'cameras'] as const,
  queryFn: ({ signal }) =>
    apiRequest<Camera[]>('/api/gear/cameras', { signal }),
});
