'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { ReactNode } from 'react';

import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import { FilmStockForm } from '#/features/film-stocks/components/film-stock-form';
import { useEditFilmStockForm } from '#/features/film-stocks/hooks/use-edit-film-stock-form';
import {
  useFilmStockWorkspace,
  workspaceStockQuery,
} from '#/features/film-stocks/hooks/use-film-stock-workspace';
import { type FilmStock } from '#/features/film-stocks/queries';

import { CatalogStatusBadge } from '#/shared/components/catalog/catalog-status';
import { isNotFound } from '#/shared/lib/api-client';

export type FilmStockEditActions = (
  stock: FilmStock,
  controller: ReturnType<typeof useEditFilmStockForm>
) => ReactNode;

export function EditFilmStockForm({
  id,
  renderActions,
}: {
  id: string;
  renderActions?: FilmStockEditActions;
}) {
  const translate = useTranslations('filmStocks');
  const workspace = useFilmStockWorkspace();
  const query = useQuery({
    ...workspaceStockQuery(workspace, id),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  if (query.data && workspace.rules.canEdit(query.data)) {
    return (
      <LoadedFilmStockForm stock={query.data} renderActions={renderActions} />
    );
  }
  if (query.data) {
    return <Unavailable message={translate('catalogReadOnly')} />;
  }
  if (query.isPending) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={translate('loadingOne')}
        className="flex flex-col gap-4 p-8"
      >
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (isNotFound(query.error)) {
    return <Unavailable message={translate('notFound')} />;
  }
  return (
    <div className="p-8">
      <Alert variant="destructive">
        <AlertDescription>{translate('loadOneFailed')}</AlertDescription>
        <AlertAction>
          <Button
            variant="outline"
            size="sm"
            disabled={query.isRefetching}
            onClick={() => void query.refetch()}
          >
            {translate(query.isRefetching ? 'retrying' : 'retry')}
          </Button>
        </AlertAction>
      </Alert>
    </div>
  );
}

function LoadedFilmStockForm({
  stock,
  renderActions,
}: {
  stock: FilmStock;
  renderActions?: FilmStockEditActions;
}) {
  const translate = useTranslations('filmStocks');
  const controller = useEditFilmStockForm(stock);
  return (
    <FilmStockForm
      heading={translate('edit', { title: `${stock.brand} ${stock.name}` })}
      submitLabel={translate('saveChanges')}
      controller={controller}
      headerActions={
        renderActions
          ? renderActions(stock, controller)
          : stock.status === 'archived' && (
              <CatalogStatusBadge status={stock.status} />
            )
      }
      currentStockId={stock.id}
      currentOriginalStock={stock.originalStock}
    />
  );
}

function Unavailable({ message }: { message: string }) {
  const translate = useTranslations('filmStocks');
  const workspace = useFilmStockWorkspace();
  return (
    <div className="p-8">
      <Alert variant="destructive">
        <AlertDescription>{message}</AlertDescription>
        <AlertAction>
          <Link
            href={workspace.listPath}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            {translate('back')}
          </Link>
        </AlertAction>
      </Alert>
    </div>
  );
}
