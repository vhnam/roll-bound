'use client';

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
import {
  FilmStockStatusBadge,
  FilmStockStatusButton,
} from '#/features/film-stocks/components/film-stock-status';
import {
  FILM_TYPE_LABELS,
  PRODUCTION_STATUS_LABELS,
  restoreFilmStockId,
} from '#/features/film-stocks/constants/film-stocks.constants';
import type { FilmStockStatusActions } from '#/features/film-stocks/hooks/use-film-stock-status';
import { useFilmStockWorkspace } from '#/features/film-stocks/hooks/use-film-stock-workspace';
import {
  boxIsoLabel,
  filmStockProcessRecommendationsLabel,
} from '#/features/film-stocks/lib/film-stock-inventory';
import type { FilmStock } from '#/features/film-stocks/queries';

import {
  MOTION_PICTURE_FILM_FORMAT_LABELS,
  STILL_FILM_FORMAT_LABELS,
} from '#/shared/constants/film-format-labels';

export function FilmStockTable({
  stocks,
  actions,
}: {
  stocks: FilmStock[];
  actions: FilmStockStatusActions;
}) {
  const workspace = useFilmStockWorkspace();
  // One width for every row, so the columns hold while rows come and go.
  const restorable =
    workspace.rules.scope === 'personal' &&
    stocks.every((stock) => stock.status === 'archived');
  return (
    <Table>
      <TableCaption className="sr-only">Film stocks</TableCaption>
      <TableHeader className="sr-only">
        <TableRow>
          <TableHead scope="col">Stock</TableHead>
          <TableHead scope="col">Source</TableHead>
          <TableHead scope="col">Type</TableHead>
          <TableHead scope="col">ISO</TableHead>
          <TableHead scope="col">Formats</TableHead>
          <TableHead scope="col">Process</TableHead>
          <TableHead scope="col">Production status</TableHead>
          <TableHead scope="col">Actions</TableHead>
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
                  Check again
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
                {stock.scope === 'personal' ? 'Mine' : 'Catalog'}
              </Badge>
              {stock.status === 'archived' && (
                <FilmStockStatusBadge status={stock.status} className="ml-2" />
              )}
            </TableCell>
            <TableCell>
              {stock.filmType ? FILM_TYPE_LABELS[stock.filmType] : 'Not set'}
            </TableCell>
            <TableCell className="font-mono">{boxIsoLabel(stock)}</TableCell>
            <TableCell>
              {[
                ...stock.formats.map(
                  (format) => `Still: ${STILL_FILM_FORMAT_LABELS[format]}`
                ),
                ...stock.motionPictureFormats.map(
                  (format) =>
                    `Cine: ${MOTION_PICTURE_FILM_FORMAT_LABELS[format]}`
                ),
              ].join(', ') || 'Not set'}
            </TableCell>
            <TableCell>
              {filmStockProcessRecommendationsLabel(
                stock.processRecommendations
              )}
            </TableCell>
            <TableCell>
              {PRODUCTION_STATUS_LABELS[stock.productionStatus]}
            </TableCell>
            <TableCell className={restorable ? 'w-44' : 'w-12'}>
              {workspace.rules.canEdit(stock) && (
                <div className="flex items-center justify-end gap-2">
                  {workspace.rules.scope === 'personal' &&
                    stock.status === 'archived' && (
                      <FilmStockStatusButton
                        id={restoreFilmStockId(stock.id)}
                        status={stock.status}
                        aria-label={`Restore ${stock.brand} ${stock.name}`}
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
