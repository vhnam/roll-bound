import { useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import {
  useFilmStockWorkspace,
  workspaceStocksQuery,
} from '#/features/film-stocks/hooks/use-film-stock-workspace';
import {
  DEFAULT_FILM_STOCK_FILTERS,
  filterFilmStocks,
  readFilmStockFilters,
  writeFilmStockFilters,
  type FilmStockFilters,
} from '#/features/film-stocks/lib/film-stock-inventory';

import { catalogTabs } from '#/shared/lib/catalog/catalog-scope';

export function useFilmStockList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const workspace = useFilmStockWorkspace();
  const { rules } = workspace;
  const query = useQuery(workspaceStocksQuery(workspace));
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
  const rows = filterFilmStocks(stocks, filters, rules);
  const tabs = catalogTabs(
    rules,
    filters,
    (tabFilters) => filterFilmStocks(stocks, tabFilters, rules).length
  );
  function selectTab(value: string) {
    apply(rules.tabs.pick(filters, value));
  }
  const sourceStocks = filterFilmStocks(
    stocks,
    {
      ...DEFAULT_FILM_STOCK_FILTERS,
      source: filters.source,
      status: filters.status,
    },
    rules
  );

  return {
    query,
    stocks,
    rows,
    tabs,
    selectTab,
    workspace,
    rules,
    filters,
    apply,
    sourceStocks,
  };
}
