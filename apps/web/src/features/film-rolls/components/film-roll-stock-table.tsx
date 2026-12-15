'use client';

import Link from 'next/link';

import type { FilmRoll } from '@roll-bound/contracts';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@roll-bound/ui/components/table';

import { ArchivedStockBadge } from '#/features/film-rolls/components/archived-stock-badge';
import {
  expiryLabel,
  type groupRolls,
} from '#/features/film-rolls/lib/film-roll-inventory';
import { filmRollTitle } from '#/features/film-rolls/lib/film-roll-title';

export function FilmRollStockTable({
  groups,
  hrefFor,
}: {
  groups: ReturnType<typeof groupRolls>;
  hrefFor: (roll: FilmRoll) => string;
}) {
  return (
    <Table>
      <TableCaption className="sr-only">Available film by stock</TableCaption>
      <TableHeader className="sr-only">
        <TableRow>
          <TableHead scope="col">Stock and format</TableHead>
          <TableHead scope="col">In stock</TableHead>
          <TableHead scope="col">Expired</TableHead>
          <TableHead scope="col">Earliest expiry</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {groups.map((group) => (
          <TableRow
            key={`${group.roll.filmStockId}:${group.roll.format}`}
            className="even:bg-muted/50"
          >
            <TableCell>
              <Link
                href={hrefFor(group.roll)}
                className="font-medium underline-offset-4 hover:underline focus-visible:underline"
              >
                {filmRollTitle(group.roll)}
              </Link>
              <ArchivedStockBadge stock={group.roll.stock} className="ml-2" />
            </TableCell>
            <TableCell>{group.count}</TableCell>
            <TableCell>{group.expired}</TableCell>
            <TableCell>
              {group.earliest ? expiryLabel(group.earliest) : 'Not recorded'}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
