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
  const tabs = rules.tabs.values.map((value) => ({
    value,
    label: rules.tabs.labels[value]!,
    selected: rules.tabs.selected(filters) === value,
    count: filterFilmStocks(stocks, rules.tabs.pick(filters, value), rules)
      .length,
  }));
  function selectTab(value: string) {
    apply(rules.tabs.pick(filters, value));
  }
  const sourceStocks = filterFilmStocks(
    stocks,
    {
      ...DEFAULT_FILM_STOCK_FILTERS,
      source: filters.source,
      status: filters.status,
      showArchived: filters.showArchived,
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
