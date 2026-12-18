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
import {
  boxIsoLabel,
  filmStockProcessRecommendationsLabel,
} from '#/features/film-stocks/lib/film-stock-inventory';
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
          <TableHead scope="col">{translate('columnSource')}</TableHead>
          <TableHead scope="col">{translate('columnType')}</TableHead>
          <TableHead scope="col">{translate('columnIso')}</TableHead>
          <TableHead scope="col">{translate('columnFormats')}</TableHead>
          <TableHead scope="col">{translate('columnProcess')}</TableHead>
          <TableHead scope="col">{translate('columnProduction')}</TableHead>
          <TableHead scope="col">{translate('columnActions')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {stocks.map((stock) => (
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
              {actions.isUnconfirmed(stock.id) && (
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => actions.checkAgain(stock.id)}
                >
                  {translate('checkAgain')}
                </Button>
              )}
              {stock.manufacturer && stock.manufacturer !== stock.brand && (
                <p className="text-xs text-muted-foreground">
                  {stock.manufacturer}
                </p>
              )}
            </TableCell>
            <TableCell>
              <Badge
                variant={stock.scope === 'personal' ? 'secondary' : 'outline'}
              >
                {translate(stock.scope === 'personal' ? 'mine' : 'catalog')}
              </Badge>
              {stock.status === 'archived' && (
                <CatalogStatusBadge status={stock.status} className="ml-2" />
              )}
            </TableCell>
            <TableCell>
              {stock.filmType ? labels.filmType(stock.filmType) : labels.notSet}
            </TableCell>
            <TableCell className="font-mono">
              {boxIsoLabel(stock, labels)}
            </TableCell>
            <TableCell>
              {[
                ...stock.formats.map(labels.stillFormatTagged),
                ...stock.motionPictureFormats.map(labels.motionFormatTagged),
              ].join(', ') || labels.notSet}
            </TableCell>
            <TableCell>
              {filmStockProcessRecommendationsLabel(
                stock.processRecommendations,
                labels
              )}
            </TableCell>
            <TableCell>
              {labels.productionStatus(stock.productionStatus)}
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
        ))}
      </TableBody>
    </Table>
  );
}
