'use client';

import { Button } from '@roll-bound/ui/components/button';

import { AddFilmStockForm } from '#/features/film-stocks/components/add-film-stock-form';
import { ArchiveStockDialog } from '#/features/film-stocks/components/archive-stock-dialog';
import {
  EditFilmStockForm,
  type FilmStockEditActions,
} from '#/features/film-stocks/components/edit-film-stock-form';
import { FilmStockList } from '#/features/film-stocks/components/film-stock-list';
import {
  FilmStockStatusBadge,
  FilmStockStatusButton,
} from '#/features/film-stocks/components/film-stock-status';
import {
  FilmStockWorkspaceContext,
  type FilmStockWorkspace,
} from '#/features/film-stocks/hooks/use-film-stock-workspace';
import { catalogRules } from '#/features/film-stocks/lib/film-stock-scope';
import {
  createCatalogStock,
  fetchCatalogStocks,
  fetchCatalogStock,
  updateCatalogStock,
} from '#/features/film-stocks/queries/film-stock-catalog.apis';

const catalogPath = '/admin/film-stocks';
const workspace: FilmStockWorkspace = {
  rules: catalogRules,
  listPath: catalogPath,
  listTitle: 'Film stock catalog',
  addLabel: 'Add catalog stock',
  visibilityNote: 'Visible to every account.',
  confirmArchive: true,
  queryKey: ['film-stocks', 'admin'],
  fetchStocks: fetchCatalogStocks,
  createStock: createCatalogStock,
  savedPath: (id) => `${catalogPath}/${encodeURIComponent(id)}/edit`,
  editPath: (id) => `${catalogPath}/${encodeURIComponent(id)}/edit`,
  openPath: (id) => `${catalogPath}/${encodeURIComponent(id)}/edit`,
  afterEditPath: () => catalogPath,
  fetchStock: fetchCatalogStock,
  updateStock: updateCatalogStock,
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

export function EditCatalogStockForm({ id }: { id: string }) {
  return (
    <FilmStockWorkspaceContext value={workspace}>
      <EditFilmStockForm id={id} renderActions={renderCatalogActions} />
    </FilmStockWorkspaceContext>
  );
}

const renderCatalogActions: FilmStockEditActions = (stock, controller) => {
  const { statusActions } = controller;
  const isPending = statusActions.isPending(stock.id);
  const hint = controller.isUnconfirmed
    ? 'Confirm your save before changing this stock’s status.'
    : controller.edit.isBlocked
      ? 'Resolve the save conflict before changing this stock’s status.'
      : controller.hasUnsavedChanges
        ? 'Save or discard your changes before changing this stock’s status.'
        : null;

  return (
    <>
      <ArchiveStockDialog actions={statusActions} />
      <FilmStockStatusBadge status={stock.status} />
      {hint && (
        <span
          id="catalog-stock-status-note"
          className="max-w-xs text-xs text-muted-foreground"
        >
          {hint}
        </span>
      )}
      {controller.canDiscardChanges && (
        <Button
          type="button"
          variant="outline"
          onClick={controller.discardChanges}
        >
          Discard changes
        </Button>
      )}
      {statusActions.isUnconfirmed(stock.id) && (
        <Button
          type="button"
          variant="outline"
          onClick={() => statusActions.checkAgain(stock.id)}
        >
          Check again
        </Button>
      )}
      <FilmStockStatusButton
        status={stock.status}
        isPending={isPending}
        disabled={!controller.canChangeStatus}
        aria-describedby={hint ? 'catalog-stock-status-note' : undefined}
        onClick={() => {
          if (controller.canChangeStatus) statusActions.changeStatus(stock);
        }}
      />
    </>
  );
};
