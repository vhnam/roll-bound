'use client';

import { IconCamera } from '@tabler/icons-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import type { ReactNode } from 'react';

import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Badge } from '@roll-bound/ui/components/badge';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';
import { toast } from '@roll-bound/ui/components/toast';
import { RichTextView } from '@roll-bound/ui/composed/rich-text-editor';

import {
  COLOR_BALANCE_LABELS,
  FILM_STOCKS_PATH,
  FILM_TYPE_LABELS,
  PRODUCTION_STATUS_LABELS,
  filmStockEditPath,
  filmStockPath,
} from '#/features/film-stocks/constants/film-stocks.constants';
import { useFilmStockDetails } from '#/features/film-stocks/hooks/use-film-stock-details';
import {
  boxIsoLabel,
  filmStockProcessRecommendationsLabel,
} from '#/features/film-stocks/lib/film-stock-inventory';
import {
  filmStockKeys,
  filmStockQuery,
  type FilmStock,
} from '#/features/film-stocks/queries';
import { updateFilmStock } from '#/features/film-stocks/queries/film-stocks.apis';
import {
  toFilmStockFields,
  toFilmStockFormValues,
} from '#/features/film-stocks/schema/film-stock-form.schema';

import { DetailsCard, DetailsList } from '#/shared/components/details-card';
import {
  MOTION_PICTURE_FILM_FORMAT_LABELS,
  STILL_FILM_FORMAT_LABELS,
} from '#/shared/constants/film-format-labels';
import { useDocumentTitle } from '#/shared/hooks/use-document-title';

export function FilmStockDetails({ id }: { id: string }) {
  const details = useFilmStockDetails(id);
  const stock = details.status === 'ready' ? details.stock : null;
  useDocumentTitle(stock ? `${stock.brand} ${stock.name}` : null);

  if (details.status === 'loading') {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading the film stock"
        className="flex flex-col gap-4 p-8"
      >
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }
  if (details.status === 'notFound') {
    return (
      <EmptyStock
        title="Film stock not found"
        description="This film stock is unavailable or the link is wrong."
      />
    );
  }
  if (details.status === 'error') {
    return (
      <div className="p-8">
        <Alert variant="destructive">
          <AlertDescription>Couldn't load this film stock.</AlertDescription>
          <AlertAction>
            <Button
              variant="outline"
              size="sm"
              disabled={details.isRetrying}
              onClick={details.retry}
            >
              {details.isRetrying ? 'Retrying…' : 'Retry'}
            </Button>
          </AlertAction>
        </Alert>
      </div>
    );
  }

  return <LoadedFilmStockDetails stock={details.stock} />;
}

function LoadedFilmStockDetails({ stock }: { stock: FilmStock }) {
  const queryClient = useQueryClient();
  const { mutateAsync: changeStatus, isPending } = useMutation({
    mutationFn: updateFilmStock,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: filmStockKeys.all }),
  });
  const isPersonal = stock.scope === 'personal';
  const changeArchiveStatus = async () => {
    try {
      await changeStatus({
        id: stock.id,
        ...toFilmStockFields(toFilmStockFormValues(stock)),
        status: stock.status === 'active' ? 'archived' : 'active',
        expectedVersion: stock.version,
      });
      await queryClient.fetchQuery({
        ...filmStockQuery(stock.id),
        staleTime: 0,
      });
      toast.add({
        title:
          stock.status === 'active'
            ? 'Film stock archived.'
            : 'Film stock restored.',
        type: 'success',
      });
    } catch {
      toast.add({
        title: 'Could not change the film stock status.',
        type: 'error',
      });
    }
  };

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-4 border-b px-8 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="truncate font-heading text-2xl">
            {stock.brand} {stock.name}
          </h1>
          <Badge variant={isPersonal ? 'secondary' : 'outline'}>
            {isPersonal ? 'Mine' : 'Catalog'}
          </Badge>
          {stock.status === 'archived' && (
            <Badge variant="secondary">Archived</Badge>
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          <Link
            href={FILM_STOCKS_PATH}
            className={buttonVariants({ variant: 'outline' })}
          >
            Back to stocks
          </Link>
          {isPersonal && stock.status === 'active' && (
            <>
              <Button
                variant="outline"
                onClick={changeArchiveStatus}
                disabled={isPending}
              >
                Archive
              </Button>
              <Link
                href={filmStockEditPath(stock.id)}
                className={buttonVariants()}
              >
                Edit
              </Link>
            </>
          )}
          {isPersonal && stock.status === 'archived' && (
            <Button onClick={changeArchiveStatus} disabled={isPending}>
              Restore
            </Button>
          )}
        </div>
      </div>
      {stock.scope === 'public' && stock.status === 'archived' && (
        <p className="border-b px-8 py-3 text-sm text-muted-foreground">
          This film stock was archived.
        </p>
      )}
      {isPersonal && stock.status === 'archived' && (
        <p className="border-b px-8 py-3 text-sm text-muted-foreground">
          You archived this film stock.
        </p>
      )}
      <div className="flex flex-col gap-6 p-8">
        <DetailsCard title="Film stock">
          <DetailsList
            rows={[
              ['Brand', stock.brand],
              ['Name', stock.name],
              ...(stock.manufacturer
                ? ([['Manufacturer', stock.manufacturer]] as [
                    string,
                    ReactNode,
                  ][])
                : []),
              ...(stock.originalStock
                ? ([
                    [
                      'Original film stock',
                      <Link
                        key="original-stock"
                        href={filmStockPath(stock.originalStock.id)}
                        className="underline underline-offset-4"
                      >
                        {stock.originalStock.brand} {stock.originalStock.name}
                      </Link>,
                    ],
                  ] as [string, ReactNode][])
                : []),
              [
                'Film type',
                stock.filmType ? FILM_TYPE_LABELS[stock.filmType] : 'Not set',
              ],
              [
                'Box ISO',
                boxIsoLabel(stock) === 'Not set'
                  ? 'Not set'
                  : boxIsoLabel(stock),
              ],
              ...(stock.formats.length
                ? ([
                    [
                      'Still formats',
                      stock.formats
                        .map((format) => STILL_FILM_FORMAT_LABELS[format])
                        .join(', '),
                    ],
                  ] as [string, ReactNode][])
                : []),
              ...(stock.motionPictureFormats.length
                ? ([
                    [
                      'Motion-picture formats',
                      stock.motionPictureFormats
                        .map(
                          (format) => MOTION_PICTURE_FILM_FORMAT_LABELS[format]
                        )
                        .join(', '),
                    ],
                  ] as [string, ReactNode][])
                : []),
              [
                'Process recommendations',
                filmStockProcessRecommendationsLabel(
                  stock.processRecommendations
                ),
              ],
              ['Color balance', COLOR_BALANCE_LABELS[stock.colorBalance]],
              [
                'Production status',
                PRODUCTION_STATUS_LABELS[stock.productionStatus],
              ],
              ...(stock.description
                ? ([
                    [
                      'Description',
                      <RichTextView
                        key="description-content"
                        value={stock.description}
                      />,
                    ],
                  ] as [string, ReactNode][])
                : []),
              ...(stock.productWebsite
                ? ([
                    [
                      'Product website',
                      <a
                        key="product-website"
                        href={stock.productWebsite}
                        target="_blank"
                        rel="noreferrer"
                        className="underline underline-offset-4"
                      >
                        {stock.productWebsite}
                      </a>,
                    ],
                  ] as [string, ReactNode][])
                : []),
              ['Source', isPersonal ? 'Mine' : 'Catalog'],
            ]}
          />
        </DetailsCard>
      </div>
    </div>
  );
}

function EmptyStock({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="p-8">
      <Alert>
        <IconCamera aria-hidden />
        <AlertDescription>
          {title}. {description}
        </AlertDescription>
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
