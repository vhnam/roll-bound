import { queryOptions } from '@tanstack/react-query';

import { fetchAdminMount, fetchAdminMounts, fetchMounts } from './mounts.apis';
import { mountKeys } from './mounts.keys';

/** GET /api/mounts */
export const mountsQuery = queryOptions({
  queryKey: mountKeys.all,
  queryFn: ({ signal }) => fetchMounts(signal),
});

/** GET /api/admin/mounts */
export const adminMountsQuery = queryOptions({
  queryKey: mountKeys.admin,
  queryFn: ({ signal }) => fetchAdminMounts(signal),
});

/** GET /api/admin/mounts/{id} */
export const adminMountQuery = (id: string) =>
  queryOptions({
    queryKey: mountKeys.detail(id),
    queryFn: ({ signal }) => fetchAdminMount(id, signal),
    // A check must always reach the api.
    staleTime: 0,
  });
