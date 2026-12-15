'use client';

import { useQuery } from '@tanstack/react-query';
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
import { FilmStockStatusBadge } from '#/features/film-stocks/components/film-stock-status';
import { useEditFilmStockForm } from '#/features/film-stocks/hooks/use-edit-film-stock-form';
import {
  useFilmStockWorkspace,
  workspaceStockQuery,
} from '#/features/film-stocks/hooks/use-film-stock-workspace';
import { type FilmStock } from '#/features/film-stocks/queries';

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
    return <Unavailable message="Catalog film stocks cannot be edited here." />;
  }
  if (query.isPending) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading the film stock"
        className="flex flex-col gap-4 p-8"
      >
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (isNotFound(query.error)) {
    return <Unavailable message="This film stock was not found." />;
  }
  return (
    <div className="p-8">
      <Alert variant="destructive">
        <AlertDescription>Couldn't load this film stock.</AlertDescription>
        <AlertAction>
          <Button
            variant="outline"
            size="sm"
            disabled={query.isRefetching}
            onClick={() => void query.refetch()}
          >
            {query.isRefetching ? 'Retrying…' : 'Retry'}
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
  const controller = useEditFilmStockForm(stock);
  return (
    <FilmStockForm
      heading={`Edit ${stock.brand} ${stock.name}`}
      submitLabel="Save changes"
      controller={controller}
      headerActions={
        renderActions ? (
          renderActions(stock, controller)
        ) : (
          <FilmStockStatusBadge status={stock.status} />
        )
      }
      currentStockId={stock.id}
      currentOriginalStock={stock.originalStock}
    />
  );
}

function Unavailable({ message }: { message: string }) {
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
            Back to film stocks
          </Link>
        </AlertAction>
      </Alert>
    </div>
  );
}
