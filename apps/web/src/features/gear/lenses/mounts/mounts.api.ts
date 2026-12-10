import { queryOptions } from '@tanstack/react-query';

import { apiRequest } from '@/shared/lib/api-client';
import type { Mount } from '@roll-bound/contracts';

export type { Mount } from '@roll-bound/contracts';

export const mountsQuery = queryOptions({
  queryKey: ['mounts'],
  queryFn: ({ signal }) => apiRequest<Mount[]>('/api/mounts', { signal }),
  staleTime: Infinity,
});
