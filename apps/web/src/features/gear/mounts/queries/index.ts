// The HTTP calls and the cache writes stay inside: the rest of the feature reads
// through the queries and writes through the mutations, so the cached lists always
// follow the api.
export type { AdminMount, Mount } from './mounts.apis';
export { mountKeys } from './mounts.keys';
export {
  adminMountQuery,
  adminMountsQuery,
  mountsQuery,
} from './mounts.queries';
export {
  useCreateMountMutation,
  useDeleteMountMutation,
  useUpdateMountMutation,
} from './mounts.mutations';
