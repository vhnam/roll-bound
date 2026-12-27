import { useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import {
  useFilmStockWorkspace,
  workspaceStocksQuery,
} from '#/features/film-stocks/hooks/use-film-stock-workspace';
import {
  DEFAULT_FILM_STOCK_FILTERS,
  filterFilmStocks,
  groupByBrand,
  readFilmStockFilters,
  writeFilmStockFilters,
  type FilmStockFilters,
} from '#/features/film-stocks/lib/film-stock-inventory';

import { catalogTabs } from '#/shared/lib/catalog/catalog-scope';
import {
  paginate,
  readPaging,
  writePaging,
  type PagingView,
} from '#/shared/lib/list/paging';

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

  const view = readPaging(new URLSearchParams(searchParams.toString()));

  function go(next: FilmStockFilters, paging: PagingView) {
    const params = new URLSearchParams(writeFilmStockFilters(next));
    writePaging(params, paging);
    const queryString = params.toString();
    router.push(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });
  }

  // New filters start at the first page, and keep the rows per page.
  const apply = (next: FilmStockFilters) => go(next, { ...view, page: 1 });

  const stocks = query.data ?? [];
  const rows = filterFilmStocks(stocks, filters, rules);
  // Grouped before the cut, so a brand's stocks stay on neighboring rows.
  const paging = {
    ...paginate(
      groupByBrand(rows).flatMap((group) => group.stocks),
      view
    ),
    setPage: (page: number) => go(filters, { ...view, page }),
    setPageSize: (pageSize: number) => go(filters, { page: 1, pageSize }),
  };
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
    paging,
    tabs,
    selectTab,
    workspace,
    rules,
    filters,
    apply,
    sourceStocks,
  };
}
