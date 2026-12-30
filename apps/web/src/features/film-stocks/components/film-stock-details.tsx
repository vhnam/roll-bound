'use client';

import { IconPackages } from '@tabler/icons-react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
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

import {
  FILM_STOCKS_PATH,
  filmStockEditPath,
  filmStockPath,
} from '#/features/film-stocks/constants/film-stocks.constants';
import { useFilmStockDetails } from '#/features/film-stocks/hooks/use-film-stock-details';
import { useFilmStockStatus } from '#/features/film-stocks/hooks/use-film-stock-status';
import {
  useFilmStockWorkspace,
  workspaceStocksQuery,
} from '#/features/film-stocks/hooks/use-film-stock-workspace';
import { boxIsoLabel } from '#/features/film-stocks/lib/film-stock-inventory';
import type { FilmStock } from '#/features/film-stocks/queries';

import { CatalogStatusButton } from '#/shared/components/catalog/catalog-status';
import { DetailsCard, DetailsList } from '#/shared/components/details-card';
import { LazyRichTextView } from '#/shared/components/lazy-rich-text-view';
import { useDocumentTitle } from '#/shared/hooks/use-document-title';
import { useLabels } from '#/shared/hooks/use-labels';

export function FilmStockDetails({ id }: { id: string }) {
  const translate = useTranslations('filmStocks');
  const details = useFilmStockDetails(id);
  const stock = details.status === 'ready' ? details.stock : null;
  useDocumentTitle(stock ? `${stock.brand} ${stock.name}` : null);

  if (details.status === 'loading') {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={translate('loadingOne')}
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
        title={translate('detailsNotFoundTitle')}
        description={translate('detailsNotFoundDescription')}
      />
    );
  }
  if (details.status === 'error') {
    return (
      <div className="p-8">
        <Alert variant="destructive">
          <AlertDescription>{translate('loadOneFailed')}</AlertDescription>
          <AlertAction>
            <Button
              variant="outline"
              size="sm"
              disabled={details.isRetrying}
              onClick={details.retry}
            >
              {translate(details.isRetrying ? 'retrying' : 'retry')}
            </Button>
          </AlertAction>
        </Alert>
      </div>
    );
  }

  return <LoadedFilmStockDetails stock={details.stock} />;
}

function LoadedFilmStockDetails({ stock }: { stock: FilmStock }) {
  const translate = useTranslations('filmStocks');
  const labels = useLabels();
  const actions = useFilmStockStatus();
  // The reverse of the original link, from the list; the row stays out until it loads.
  const { data: stocks = [] } = useQuery(
    workspaceStocksQuery(useFilmStockWorkspace())
  );
  const derived = stocks.filter((other) => other.originalStockId === stock.id);
  const isPending = actions.isPending(stock.id);
  const isPersonal = stock.scope === 'personal';
  const changeArchiveStatus = () => actions.changeStatus(stock);

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-4 border-b px-8 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="truncate font-heading text-2xl">
            {stock.brand} {stock.name}
          </h1>
          <Badge variant={isPersonal ? 'secondary' : 'outline'}>
            {translate(isPersonal ? 'mine' : 'catalog')}
          </Badge>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link
            href={FILM_STOCKS_PATH}
            className={buttonVariants({ variant: 'outline' })}
          >
            {translate('backToStocks')}
          </Link>
          {actions.isUnconfirmed(stock.id) && (
            <Button
              variant="outline"
              onClick={() => actions.checkAgain(stock.id)}
            >
              {translate('checkAgain')}
            </Button>
          )}
          {stock.status === 'active' && (
            <Link
              href={`/film/rolls/new?filmStockId=${stock.id}`}
              className={buttonVariants()}
            >
              {translate('addRolls')}
            </Link>
          )}
          {isPersonal && (
            <CatalogStatusButton
              status={stock.status}
              isPending={isPending}
              onClick={changeArchiveStatus}
            />
          )}
          {isPersonal && stock.status === 'active' && (
            <Link
              href={filmStockEditPath(stock.id)}
              className={buttonVariants()}
            >
              {translate('editAction')}
            </Link>
          )}
        </div>
      </div>
      {stock.scope === 'public' && stock.status === 'archived' && (
        <p className="border-b px-8 py-3 text-sm text-muted-foreground">
          {translate('archivedNote')}
        </p>
      )}
      {isPersonal && stock.status === 'archived' && (
        <p className="border-b px-8 py-3 text-sm text-muted-foreground">
          {translate('youArchivedNote')}
        </p>
      )}
      <div className="flex flex-col gap-6 p-8">
        <DetailsCard title={translate('card')}>
          <DetailsList
            rows={[
              [translate('brand'), stock.brand],
              [translate('name'), stock.name],
              ...(stock.manufacturer
                ? ([[translate('manufacturerRow'), stock.manufacturer]] as [
                    string,
                    ReactNode,
                  ][])
                : []),
              ...(stock.originalStock
                ? ([
                    [
                      translate('originalRow'),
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
              ...(derived.length
                ? ([
                    [
                      translate('derivedRow'),
                      <ul key="derived-stocks">
                        {derived.map((other) => (
                          <li key={other.id}>
                            <Link
                              href={filmStockPath(other.id)}
                              className="underline underline-offset-4"
                            >
                              {other.brand} {other.name}
                            </Link>
                          </li>
                        ))}
                      </ul>,
                    ],
                  ] as [string, ReactNode][])
                : []),
              [
                translate('filmTypeRow'),
                stock.filmType
                  ? labels.filmType(stock.filmType)
                  : labels.notSet,
              ],
              [translate('boxIsoRow'), boxIsoLabel(stock, labels)],
              ...(stock.formats.length
                ? ([
                    [
                      translate('stillFormatsRow'),
                      stock.formats.map(labels.stillFormat).join(', '),
                    ],
                  ] as [string, ReactNode][])
                : []),
              ...(stock.motionPictureFormats.length
                ? ([
                    [
                      translate('motionFormatsRow'),
                      stock.motionPictureFormats
                        .map(labels.motionFormat)
                        .join(', '),
                    ],
                  ] as [string, ReactNode][])
                : []),
              [
                translate('processesRow'),
                stock.processRecommendations.length ? (
                  <ul
                    key="process-recommendations"
                    className="flex flex-wrap gap-2"
                  >
                    {stock.processRecommendations.map(
                      ({ process, recommendedShootingIso }) => (
                        <li key={process}>
                          <Badge variant="outline">
                            {labels.process(process)}
                            {recommendedShootingIso !== null &&
                              ` · ISO ${recommendedShootingIso}`}
                          </Badge>
                        </li>
                      )
                    )}
                  </ul>
                ) : (
                  labels.notSet
                ),
              ],
              [
                translate('colorBalanceRow'),
                labels.colorBalance(stock.colorBalance),
              ],
              [
                translate('productionStatusRow'),
                labels.productionStatus(stock.productionStatus),
              ],
              ...(stock.description
                ? ([
                    [
                      translate('descriptionRow'),
                      <LazyRichTextView
                        key="description-content"
                        value={stock.description}
                      />,
                    ],
                  ] as [string, ReactNode][])
                : []),
              ...(stock.productWebsite
                ? ([
                    [
                      translate('websiteRow'),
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
              [
                translate('columnSource'),
                translate(isPersonal ? 'mine' : 'catalog'),
              ],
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
  const translate = useTranslations('filmStocks');
  return (
    <div className="p-8">
      <Alert>
        <IconPackages aria-hidden />
        <AlertDescription>
          {title}. {description}
        </AlertDescription>
        <AlertAction>
          <Link
            href={FILM_STOCKS_PATH}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            {translate('back')}
          </Link>
        </AlertAction>
      </Alert>
    </div>
  );
}
