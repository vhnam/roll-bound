import { useTranslations } from 'next-intl';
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

/** The workspace's own wording: the list title, the add action, and whether the catalog's visibility note shows. */
export function useFilmStockText() {
  const translate = useTranslations('filmStocks');
  const isCatalog = useFilmStockWorkspace().rules.scope === 'public';
  return {
    listTitle: translate(isCatalog ? 'catalogTitle' : 'title'),
    addLabel: translate(isCatalog ? 'catalogAdd' : 'add'),
    visibilityNote: isCatalog ? translate('catalogVisibility') : null,
    emptyDescription: translate(isCatalog ? 'emptyCatalog' : 'emptyPersonal'),
  };
}

export const workspaceStocksQuery = (workspace: FilmStockWorkspace) =>
  catalogListQuery(workspace.queryKey, workspace.fetchStocks);

export const workspaceStockQuery = (
  workspace: FilmStockWorkspace,
  id: string
) => catalogItemQuery(workspace.queryKey, id, workspace.fetchStock);
