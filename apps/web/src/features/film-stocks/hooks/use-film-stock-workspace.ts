import { queryOptions } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import {
  FILM_STOCKS_PATH,
  filmStockEditPath,
  filmStockPath,
} from '#/features/film-stocks/constants/film-stocks.constants';
import {
  createFilmStock,
  fetchFilmStocks,
  fetchFilmStock,
  updateFilmStock,
} from '#/features/film-stocks/queries/film-stocks.apis';
import { filmStockKeys } from '#/features/film-stocks/queries/film-stocks.keys';

export type FilmStockWorkspace = {
  scope: 'personal' | 'public';
  listPath: string;
  listTitle: string;
  addLabel: string;
  visibilityNote?: string;
  queryKey: readonly string[];
  fetchStocks: typeof fetchFilmStocks;
  createStock: typeof createFilmStock;
  savedPath: (id: string) => string;
  editPath: (id: string) => string;
  afterEditPath: (id: string) => string;
  fetchStock: typeof fetchFilmStock;
  updateStock: typeof updateFilmStock;
};

export const FilmStockWorkspaceContext = createContext<FilmStockWorkspace>({
  scope: 'personal',
  listPath: FILM_STOCKS_PATH,
  listTitle: 'Film stocks',
  addLabel: 'Add film stock',
  queryKey: filmStockKeys.all,
  fetchStocks: fetchFilmStocks,
  createStock: createFilmStock,
  savedPath: filmStockEditPath,
  editPath: filmStockEditPath,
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
