'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { Badge } from '@roll-bound/ui/components/badge';
import { Button } from '@roll-bound/ui/components/button';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@roll-bound/ui/components/table';

import { FilmStockRowMenu } from '#/features/film-stocks/components/film-stock-row-menu';
import { restoreButtonId } from '#/features/film-stocks/constants/film-stocks.constants';
import type { FilmStockStatusActions } from '#/features/film-stocks/hooks/use-film-stock-status';
import { useFilmStockWorkspace } from '#/features/film-stocks/hooks/use-film-stock-workspace';
import { boxIsoLabel } from '#/features/film-stocks/lib/film-stock-inventory';
import type { FilmStock } from '#/features/film-stocks/queries';

import {
  CatalogStatusBadge,
  CatalogStatusButton,
} from '#/shared/components/catalog/catalog-status';
import { useLabels } from '#/shared/hooks/use-labels';

export function FilmStockTable({
  stocks,
  actions,
}: {
  stocks: FilmStock[];
  actions: FilmStockStatusActions;
}) {
  const translate = useTranslations('filmStocks');
  const labels = useLabels();
  const workspace = useFilmStockWorkspace();
  // One width for every row, so the columns hold while rows come and go.
  const showsRestore = stocks.every(workspace.rules.canRestore);
  return (
    <Table>
      <TableCaption className="sr-only">{translate('title')}</TableCaption>
      <TableHeader className="sr-only">
        <TableRow>
          <TableHead scope="col">{translate('columnStock')}</TableHead>
          <TableHead scope="col">{translate('columnIso')}</TableHead>
          <TableHead scope="col">{translate('columnType')}</TableHead>
          <TableHead scope="col">{translate('columnFormats')}</TableHead>
          <TableHead scope="col">{translate('columnActions')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {stocks.map((stock) => {
          // Still formats need the "Still" tag only beside motion-picture ones.
          const formats = stock.motionPictureFormats.length
            ? [
                ...stock.formats.map(labels.stillFormatTagged),
                ...stock.motionPictureFormats.map(labels.motionFormatTagged),
              ]
            : stock.formats.map(labels.rollFormat);
          return (
            <TableRow
              key={stock.id}
              className={
                actions.isLeaving(stock.id)
                  ? 'opacity-0 transition-opacity duration-200 even:bg-muted/50'
                  : 'even:bg-muted/50'
              }
            >
              <TableCell className="whitespace-normal">
                <Link
                  href={workspace.openPath(stock.id)}
                  className="font-medium underline-offset-4 hover:underline focus-visible:underline"
                >
                  {stock.brand} {stock.name}
                </Link>
                {stock.scope === 'personal' && (
                  <Badge variant="secondary" className="ml-2">
                    {translate('mine')}
                  </Badge>
                )}
                {stock.status === 'archived' && (
                  <CatalogStatusBadge status={stock.status} className="ml-2" />
                )}
                {stock.productionStatus === 'discontinued' && (
                  <Badge variant="warning" className="ml-2">
                    {labels.productionStatus(stock.productionStatus)}
                  </Badge>
                )}
                {actions.isUnconfirmed(stock.id) && (
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => actions.checkAgain(stock.id)}
                  >
                    {translate('checkAgain')}
                  </Button>
                )}
                {stock.originalStock && (
                  <p className="mt-1 text-muted-foreground">
                    {translate('originalRow')}: {stock.originalStock.brand}{' '}
                    {stock.originalStock.name}
                  </p>
                )}
              </TableCell>
              <TableCell className="w-20 font-heading text-sm font-bold tabular-nums">
                {boxIsoLabel(stock, labels)}
              </TableCell>
              <TableCell className="w-40">
                {stock.filmType ? (
                  <Badge variant="secondary">
                    {labels.filmType(stock.filmType)}
                  </Badge>
                ) : (
                  <span className="text-muted-foreground">{labels.notSet}</span>
                )}
              </TableCell>
              <TableCell className="w-64 whitespace-normal">
                <span className="flex flex-wrap gap-1.5">
                  {formats.map((format) => (
                    <Badge key={format} variant="outline">
                      {format}
                    </Badge>
                  ))}
                </span>
              </TableCell>
              <TableCell className={showsRestore ? 'w-44' : 'w-12'}>
                {workspace.rules.canEdit(stock) && (
                  <div className="flex items-center justify-end gap-2">
                    {workspace.rules.canRestore(stock) && (
                      <CatalogStatusButton
                        id={restoreButtonId(stock.id)}
                        status={stock.status}
                        aria-label={translate('restoreTitle', {
                          title: `${stock.brand} ${stock.name}`,
                        })}
                        isPending={actions.isPending(stock.id)}
                        onClick={() => actions.changeStatus(stock)}
                      />
                    )}
                    <FilmStockRowMenu stock={stock} actions={actions} />
                  </div>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
