'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';

import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import { FilmStockForm } from '#/features/film-stocks/components/film-stock-form';
import { FILM_STOCKS_PATH } from '#/features/film-stocks/constants/film-stocks.constants';
import { useEditFilmStockForm } from '#/features/film-stocks/hooks/use-edit-film-stock-form';
import { filmStockQuery, type FilmStock } from '#/features/film-stocks/queries';

import { isNotFound } from '#/shared/lib/api-client';

export function EditFilmStockForm({ id }: { id: string }) {
  const query = useQuery({
    ...filmStockQuery(id),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  if (query.data?.scope === 'personal') {
    return <LoadedFilmStockForm stock={query.data} />;
  }
  if (query.data?.scope === 'public') {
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

function LoadedFilmStockForm({ stock }: { stock: FilmStock }) {
  return (
    <FilmStockForm
      heading={`Edit ${stock.brand} ${stock.name}`}
      submitLabel="Save changes"
      controller={useEditFilmStockForm(stock)}
      currentStockId={stock.id}
      currentOriginalStock={stock.originalStock}
    />
  );
}

function Unavailable({ message }: { message: string }) {
  return (
    <div className="p-8">
      <Alert variant="destructive">
        <AlertDescription>{message}</AlertDescription>
        <AlertAction>
          <Link
            href={FILM_STOCKS_PATH}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Back to film stocks
          </Link>
        </AlertAction>
      </Alert>
    </div>
  );
}
