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
  groupByBrand,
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
          <TableHead scope="col">{translate('columnIso')}</TableHead>
          <TableHead scope="col">{translate('columnType')}</TableHead>
          <TableHead scope="col">{translate('columnFormats')}</TableHead>
          <TableHead scope="col">{translate('columnActions')}</TableHead>
        </TableRow>
      </TableHeader>
      {groupByBrand(stocks).map((group) => (
        <TableBody key={group.key} className="border-b last:border-b-0">
          <TableRow className="hover:bg-transparent">
            <th
              scope="rowgroup"
              colSpan={5}
              className="px-2 pt-5 pb-2 text-left font-heading text-sm font-medium"
            >
              {group.brand}
              {group.manufacturer && (
                <span className="ml-2 font-sans text-xs font-normal text-muted-foreground">
                  {group.manufacturer}
                </span>
              )}
            </th>
          </TableRow>
          {group.stocks.map((stock) => {
            // Still formats need the "Still" tag only beside motion-picture ones.
            const formats = stock.motionPictureFormats.length
              ? [
                  ...stock.formats.map(labels.stillFormatTagged),
                  ...stock.motionPictureFormats.map(labels.motionFormatTagged),
                ]
              : stock.formats.map(labels.rollFormat);
            const ownMaker =
              !group.manufacturer &&
              stock.manufacturer !== stock.brand &&
              stock.manufacturer;
            return (
              <TableRow
                key={stock.id}
                className={
                  actions.isLeaving(stock.id)
                    ? 'opacity-0 transition-opacity duration-200 even:bg-muted/50'
                    : 'even:bg-muted/50'
                }
              >
                <TableCell className="w-2/5 pl-6 whitespace-normal">
                  <Link
                    href={workspace.openPath(stock.id)}
                    className="font-medium underline-offset-4 hover:underline focus-visible:underline"
                  >
                    {/* The brand heads the group, but the link still names the whole stock. */}
                    <span className="sr-only">{stock.brand} </span>
                    {stock.name}
                  </Link>
                  {stock.scope === 'personal' && (
                    <Badge variant="secondary" className="ml-2">
                      {translate('mine')}
                    </Badge>
                  )}
                  {stock.status === 'archived' && (
                    <CatalogStatusBadge
                      status={stock.status}
                      className="ml-2"
                    />
                  )}
                  {stock.productionStatus === 'discontinued' && (
                    <Badge variant="outline" className="ml-2">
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
                  {ownMaker && (
                    <p className="text-muted-foreground">{ownMaker}</p>
                  )}
                </TableCell>
                <TableCell className="w-20 font-heading text-sm font-bold tabular-nums">
                  {boxIsoLabel(stock, labels)}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {stock.filmType
                    ? labels.filmType(stock.filmType)
                    : labels.notSet}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {formats.join(' · ') || labels.notSet}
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
      ))}
    </Table>
  );
}
