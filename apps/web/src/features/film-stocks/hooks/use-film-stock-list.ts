import { useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import {
  DEFAULT_FILM_STOCK_FILTERS,
  filterFilmStocks,
  readFilmStockFilters,
  writeFilmStockFilters,
  type FilmStockFilters,
} from '#/features/film-stocks/lib/film-stock-inventory';
import { filmStocksQuery } from '#/features/film-stocks/queries';

export function useFilmStockList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = useQuery(filmStocksQuery);
  const filters = readFilmStockFilters(
    new URLSearchParams(searchParams.toString())
  );

  function apply(next: FilmStockFilters) {
    const queryString = writeFilmStockFilters(next);
    router.push(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });
  }

  const stocks = query.data ?? [];
  const rows = filterFilmStocks(stocks, filters);
  const counts = {
    all: filterFilmStocks(stocks, { ...filters, source: 'all' }).length,
    catalog: filterFilmStocks(stocks, { ...filters, source: 'catalog' }).length,
    mine: filterFilmStocks(stocks, { ...filters, source: 'mine' }).length,
  };
  const sourceStocks = filterFilmStocks(stocks, {
    ...DEFAULT_FILM_STOCK_FILTERS,
    source: filters.source,
    showArchived: filters.showArchived,
  });

  return {
    query,
    stocks,
    rows,
    counts,
    filters,
    apply,
    sourceStocks,
  };
}
