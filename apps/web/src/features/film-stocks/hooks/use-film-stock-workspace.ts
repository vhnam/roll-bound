import { queryOptions } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import {
  FILM_STOCKS_PATH,
  filmStockEditPath,
  filmStockPath,
} from '#/features/film-stocks/constants/film-stocks.constants';
import {
  type FilmStockScopeRules,
  personalRules,
} from '#/features/film-stocks/lib/film-stock-scope';
import {
  createFilmStock,
  fetchFilmStocks,
  fetchFilmStock,
  updateFilmStock,
} from '#/features/film-stocks/queries/film-stocks.apis';
import { filmStockKeys } from '#/features/film-stocks/queries/film-stocks.keys';

export type FilmStockWorkspace = {
  rules: FilmStockScopeRules;
  listPath: string;
  listTitle: string;
  addLabel: string;
  visibilityNote?: string;
  /** Archiving asks first, and says how many rolls use the stock. */
  confirmArchive?: boolean;
  queryKey: readonly string[];
  fetchStocks: typeof fetchFilmStocks;
  createStock: typeof createFilmStock;
  savedPath: (id: string) => string;
  editPath: (id: string) => string;
  /** Where a row in the list leads. */
  openPath: (id: string) => string;
  afterEditPath: (id: string) => string;
  fetchStock: typeof fetchFilmStock;
  updateStock: typeof updateFilmStock;
};

export const FilmStockWorkspaceContext = createContext<FilmStockWorkspace>({
  rules: personalRules,
  listPath: FILM_STOCKS_PATH,
  listTitle: 'Film stocks',
  addLabel: 'Add film stock',
  queryKey: filmStockKeys.all,
  fetchStocks: fetchFilmStocks,
  createStock: createFilmStock,
  savedPath: filmStockEditPath,
  editPath: filmStockEditPath,
  openPath: filmStockPath,
  afterEditPath: filmStockPath,
  fetchStock: fetchFilmStock,
  updateStock: updateFilmStock,
});

export const useFilmStockWorkspace = () =>
  useContext(FilmStockWorkspaceContext);

export function workspaceStocksQuery(workspace: FilmStockWorkspace) {
  return queryOptions({
    queryKey: workspace.queryKey,
    queryFn: ({ signal }) => workspace.fetchStocks(signal),
  });
}

export function workspaceStockQuery(workspace: FilmStockWorkspace, id: string) {
  return queryOptions({
    queryKey: [...workspace.queryKey, id],
    queryFn: ({ signal }) => workspace.fetchStock(id, signal),
    staleTime: 0,
  });
}
