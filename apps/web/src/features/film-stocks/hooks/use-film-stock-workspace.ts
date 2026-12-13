import { queryOptions } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import {
  FILM_STOCKS_PATH,
  filmStockEditPath,
} from '#/features/film-stocks/constants/film-stocks.constants';
import {
  createFilmStock,
  fetchFilmStocks,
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
});

export const useFilmStockWorkspace = () =>
  useContext(FilmStockWorkspaceContext);

export function workspaceStocksQuery(workspace: FilmStockWorkspace) {
  return queryOptions({
    queryKey: workspace.queryKey,
    queryFn: ({ signal }) => workspace.fetchStocks(signal),
  });
}
