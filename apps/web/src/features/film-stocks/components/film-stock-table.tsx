'use client';

import Link from 'next/link';

import { Badge } from '@roll-bound/ui/components/badge';

import {
  FILM_PROCESS_LABELS,
  FILM_SIZE_LABELS,
  FILM_TYPE_LABELS,
  PRODUCTION_STATUS_LABELS,
  filmStockPath,
} from '#/features/film-stocks/constants/film-stocks.constants';
import { boxIsoLabel } from '#/features/film-stocks/lib/film-stock-inventory';
import type { FilmStock } from '#/features/film-stocks/queries';

export function FilmStockTable({ stocks }: { stocks: FilmStock[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">Film stocks</caption>
        <thead className="sr-only">
          <tr>
            <th>Stock</th>
            <th>Source</th>
            <th>Type</th>
            <th>ISO</th>
            <th>Formats</th>
            <th>Process</th>
            <th>Production status</th>
          </tr>
        </thead>
        <tbody>
          {stocks.map((stock, index) => (
            <tr
              key={stock.id}
              className={index % 2 === 0 ? 'bg-muted/50' : undefined}
            >
              <td className="px-4 py-3">
                <Link
                  href={filmStockPath(stock.id)}
                  className="font-medium underline-offset-4 hover:underline focus-visible:underline"
                >
                  {stock.brand} {stock.name}
                </Link>
                {stock.manufacturer && stock.manufacturer !== stock.brand && (
                  <p className="text-xs text-muted-foreground">
                    {stock.manufacturer}
                  </p>
                )}
              </td>
              <td className="px-4 py-3">
                <Badge
                  variant={stock.scope === 'personal' ? 'secondary' : 'outline'}
                >
                  {stock.scope === 'personal' ? 'Mine' : 'Catalog'}
                </Badge>
                {stock.status === 'archived' && (
                  <Badge variant="secondary" className="ml-2">
                    Archived
                  </Badge>
                )}
              </td>
              <td className="px-4 py-3">
                {stock.filmType ? FILM_TYPE_LABELS[stock.filmType] : 'Not set'}
              </td>
              <td className="px-4 py-3 font-mono">{boxIsoLabel(stock)}</td>
              <td className="px-4 py-3">
                {stock.formats
                  .map((format) => FILM_SIZE_LABELS[format])
                  .join(', ') || 'Not set'}
              </td>
              <td className="px-4 py-3">
                {stock.process ? FILM_PROCESS_LABELS[stock.process] : 'Not set'}
              </td>
              <td className="px-4 py-3">
                {PRODUCTION_STATUS_LABELS[stock.productionStatus]}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
