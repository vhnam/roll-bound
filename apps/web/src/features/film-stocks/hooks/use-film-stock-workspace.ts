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

import {
  catalogItemQuery,
  catalogListQuery,
} from '#/shared/lib/catalog/catalog-queries';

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

export const workspaceStocksQuery = (workspace: FilmStockWorkspace) =>
  catalogListQuery(workspace.queryKey, workspace.fetchStocks);

export const workspaceStockQuery = (
  workspace: FilmStockWorkspace,
  id: string
) => catalogItemQuery(workspace.queryKey, id, workspace.fetchStock);
