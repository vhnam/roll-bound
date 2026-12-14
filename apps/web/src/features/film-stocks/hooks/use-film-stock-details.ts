import { useQuery } from '@tanstack/react-query';

import { filmStockQuery } from '#/features/film-stocks/queries';

export function useFilmStockDetails(id: string) {
  const query = useQuery(filmStockQuery(id));
  const stock = query.data;
  if (stock) return { status: 'ready' as const, stock, retry: query.refetch };
  if (query.isPending) return { status: 'loading' as const };
  if (
    query.error &&
    'code' in query.error &&
    query.error.code === 'NOT_FOUND'
  ) {
    return { status: 'notFound' as const };
  }
  return {
    status: 'error' as const,
    isRetrying: query.isRefetching,
    retry: () => void query.refetch(),
  };
}
