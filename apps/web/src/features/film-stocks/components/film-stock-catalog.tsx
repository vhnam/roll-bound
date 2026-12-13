'use client';

import { AddFilmStockForm } from '#/features/film-stocks/components/add-film-stock-form';
import { FilmStockList } from '#/features/film-stocks/components/film-stock-list';
import {
  FilmStockWorkspaceContext,
  type FilmStockWorkspace,
} from '#/features/film-stocks/hooks/use-film-stock-workspace';
import {
  createCatalogStock,
  fetchCatalogStocks,
} from '#/features/film-stocks/queries/film-stock-catalog.apis';

const catalogPath = '/admin/film-stocks';
const workspace: FilmStockWorkspace = {
  scope: 'public',
  listPath: catalogPath,
  listTitle: 'Film stock catalog',
  addLabel: 'Add catalog stock',
  visibilityNote: 'Visible to every account.',
  queryKey: ['film-stocks', 'admin'],
  fetchStocks: fetchCatalogStocks,
  createStock: createCatalogStock,
  savedPath: () => catalogPath,
};

export function FilmStockCatalog() {
  return (
    <FilmStockWorkspaceContext value={workspace}>
      <FilmStockList />
    </FilmStockWorkspaceContext>
  );
}

export function AddCatalogStockForm() {
  return (
    <FilmStockWorkspaceContext value={workspace}>
      <AddFilmStockForm />
    </FilmStockWorkspaceContext>
  );
}
