import { queryOptions } from '@tanstack/react-query';

import { fetchFilmStock, fetchFilmStocks } from './film-stocks.apis';
import { filmStockKeys } from './film-stocks.keys';

export const filmStocksQuery = queryOptions({
  queryKey: filmStockKeys.all,
  queryFn: ({ signal }) => fetchFilmStocks(signal),
});

export const filmStockQuery = (id: string) =>
  queryOptions({
    queryKey: filmStockKeys.detail(id),
    queryFn: ({ signal }) => fetchFilmStock(id, signal),
    staleTime: 0,
  });
