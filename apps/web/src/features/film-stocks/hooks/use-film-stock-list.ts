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

export function useFilmStockList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const workspace = useFilmStockWorkspace();
  const catalog = workspace.scope === 'public';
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
  const rows = filterFilmStocks(stocks, filters, catalog);
  const tabValues = catalog
    ? (['all', 'active', 'archived'] as const)
    : (['all', 'catalog', 'mine'] as const);
  const labels = {
    all: 'All',
    active: 'Active',
    archived: 'Archived',
    catalog: 'Catalog',
    mine: 'Mine',
  };
  const tabs = tabValues.map((value) => ({
    value,
    label: labels[value],
    selected: (catalog ? filters.status : filters.source) === value,
    count: filterFilmStocks(
      stocks,
      {
        ...filters,
        ...(catalog
          ? { status: value as FilmStockFilters['status'] }
          : { source: value as FilmStockFilters['source'] }),
      },
      catalog
    ).length,
  }));
  function selectTab(value: (typeof tabValues)[number]) {
    apply({
      ...filters,
      ...(catalog
        ? { status: value as FilmStockFilters['status'] }
        : { source: value as FilmStockFilters['source'] }),
    });
  }
  const sourceStocks = filterFilmStocks(
    stocks,
    {
      ...DEFAULT_FILM_STOCK_FILTERS,
      source: filters.source,
      status: filters.status,
      showArchived: filters.showArchived,
    },
    catalog
  );

  return {
    query,
    stocks,
    rows,
    tabs,
    selectTab,
    workspace,
    catalog,
    filters,
    apply,
    sourceStocks,
  };
}
