'use client';

import { useTranslations } from 'next-intl';

import { Button } from '@roll-bound/ui/components/button';

import { AddFilmStockForm } from '#/features/film-stocks/components/add-film-stock-form';
import { ArchiveStockDialog } from '#/features/film-stocks/components/archive-stock-dialog';
import {
  EditFilmStockForm,
  type FilmStockEditActions,
} from '#/features/film-stocks/components/edit-film-stock-form';
import { FilmStockList } from '#/features/film-stocks/components/film-stock-list';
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

import {
  CatalogStatusBadge,
  CatalogStatusButton,
} from '#/shared/components/catalog/catalog-status';

const catalogPath = '/admin/film-stocks';
const workspace: FilmStockWorkspace = {
  rules: catalogRules,
  listPath: catalogPath,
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

const renderCatalogActions: FilmStockEditActions = (stock, controller) => (
  <CatalogActions stock={stock} controller={controller} />
);

function CatalogActions({
  stock,
  controller,
}: {
  stock: Parameters<FilmStockEditActions>[0];
  controller: Parameters<FilmStockEditActions>[1];
}) {
  const translate = useTranslations('filmStocks');
  const { statusActions } = controller;
  const isPending = statusActions.isPending(stock.id);
  const hint = controller.isUnconfirmed
    ? translate('statusHintUnconfirmed')
    : controller.edit.isBlocked
      ? translate('statusHintConflict')
      : controller.hasUnsavedChanges
        ? translate('statusHintUnsaved')
        : null;

  return (
    <>
      <ArchiveStockDialog actions={statusActions} />
      {stock.status === 'archived' && (
        <CatalogStatusBadge status={stock.status} />
      )}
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
          {translate('discard')}
        </Button>
      )}
      {statusActions.isUnconfirmed(stock.id) && (
        <Button
          type="button"
          variant="outline"
          onClick={() => statusActions.checkAgain(stock.id)}
        >
          {translate('checkAgain')}
        </Button>
      )}
      <CatalogStatusButton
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
}
