import { queryOptions } from '@tanstack/react-query';

import type { Mount } from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

export type { Mount } from '@roll-bound/contracts';

export const mountsQuery = queryOptions({
  queryKey: ['mounts'],
  queryFn: ({ signal }) => apiRequest<Mount[]>('/api/mounts', { signal }),
  staleTime: Infinity,
});
