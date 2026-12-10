import { queryOptions } from '@tanstack/react-query';

import { fetchLens, fetchLenses } from './lenses.apis';
import { lensKeys } from './lenses.keys';

/** GET /api/gear/lenses */
export const lensesQuery = queryOptions({
  queryKey: lensKeys.all,
  queryFn: ({ signal }) => fetchLenses(signal),
});

/** GET /api/gear/lenses/{id} */
export const lensQuery = (id: string) =>
  queryOptions({
    queryKey: lensKeys.detail(id),
    queryFn: ({ signal }) => fetchLens(id, signal),
    // A check must always reach the api.
    staleTime: 0,
  });
