'use client';

import { useTranslations } from 'next-intl';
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

import { filmRollTitle } from '#/shared/lib/film-roll-title';

export function FilmRollStockTable({
  groups,
  hrefFor,
}: {
  groups: ReturnType<typeof groupRolls>;
  hrefFor: (roll: FilmRoll) => string;
}) {
  const translate = useTranslations('filmRolls.table');
  return (
    <Table>
      <TableCaption className="sr-only">
        {translate('stockCaption')}
      </TableCaption>
      <TableHeader className="sr-only">
        <TableRow>
          <TableHead scope="col">{translate('stockAndFormat')}</TableHead>
          <TableHead scope="col">{translate('inStock')}</TableHead>
          <TableHead scope="col">{translate('expired')}</TableHead>
          <TableHead scope="col">{translate('earliestExpiry')}</TableHead>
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
              {group.earliest
                ? expiryLabel(group.earliest, translate('notRecorded'))
                : translate('notRecorded')}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
