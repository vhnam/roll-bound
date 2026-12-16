import { queryOptions } from '@tanstack/react-query';

/** A catalog workspace's list, cached under the workspace's key. */
export const catalogListQuery = <Item>(
  queryKey: readonly string[],
  fetchAll: (signal?: AbortSignal) => Promise<Item[]>
) =>
  queryOptions({
    queryKey,
    queryFn: ({ signal }) => fetchAll(signal),
  });

/** One item of a catalog workspace, under the list's key, read fresh on every open. */
export const catalogItemQuery = <Item>(
  queryKey: readonly string[],
  id: string,
  fetchOne: (id: string, signal?: AbortSignal) => Promise<Item>
) =>
  queryOptions({
    queryKey: [...queryKey, id],
    queryFn: ({ signal }) => fetchOne(id, signal),
    staleTime: 0,
  });
