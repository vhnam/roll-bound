import { useFormatter, useTranslations } from 'next-intl';
import { useId, type ReactNode } from 'react';

import type { FilmRoll } from '@roll-bound/contracts';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@roll-bound/ui/components/table';

import {
  countByBrand,
  spendBySource,
  totalPrices,
} from '#/features/home/lib/roll-stats';

import { useFormatPrice } from '#/shared/components/details-card';
import { ListFrame } from '#/shared/components/list/list-frame';

type Row = { key: string; name: ReactNode; count: string; spent: ReactNode };

/** A titled table of names with their rolls and spending. */
function StatTable({
  title,
  columns,
  rows,
}: {
  title: string;
  columns: string[];
  rows: Row[];
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId}>
      <ListFrame
        toolbar={
          <h2
            id={headingId}
            className="px-2 py-1 font-heading text-sm font-medium"
          >
            {title}
          </h2>
        }
      >
        <Table aria-labelledby={headingId}>
          <TableHeader>
            <TableRow>
              {columns.map((column, index) => (
                <TableHead
                  key={column}
                  scope="col"
                  className={index ? 'px-4 text-right' : 'px-4'}
                >
                  {column}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(({ key, name, count, spent }) => (
              <TableRow key={key} className="even:bg-muted/50">
                <TableHead
                  scope="row"
                  className="h-auto px-4 py-2 font-normal whitespace-normal"
                >
                  {name}
                </TableHead>
                <TableCell className="px-4 text-right tabular-nums">
                  {count}
                </TableCell>
                <TableCell className="px-4 text-right tabular-nums">
                  {spent}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ListFrame>
    </section>
  );
}

export function RollStats({ rolls }: { rolls: FilmRoll[] }) {
  const translate = useTranslations('home.stats');
  const format = useFormatter();
  const formatPrice = useFormatPrice();
  const totals = totalPrices(rolls);
  const sources = spendBySource(rolls);

  // One line per currency: nothing is converted.
  const amounts = (prices: { currency: string; amount: number }[]) =>
    prices.length === 0
      ? '—'
      : prices.map((price) => (
          <span key={price.currency} className="block">
            {formatPrice(price)}
          </span>
        ));
  const inline = (prices: { currency: string; amount: number }[]) =>
    prices.map(formatPrice).join(' + ');
  const summary = [
    translate('rollCount', { count: rolls.length }),
    totals.length > 0 && translate('spent', { amount: inline(totals) }),
    totals.length > 0 &&
      translate('average', {
        amount: inline(
          totals.map(({ currency, amount, count }) => ({
            currency,
            amount: amount / count,
          }))
        ),
      }),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="flex flex-col gap-3 border-t pt-6">
      <p className="text-sm font-medium tabular-nums">{summary}</p>
      <div className="grid grid-cols-2 items-start gap-6">
        <StatTable
          title={translate('brandTitle')}
          columns={[
            translate('brand'),
            translate('rolls'),
            translate('totalSpent'),
          ]}
          rows={countByBrand(rolls).map((brand) => ({
            key: brand.key,
            name: brand.name,
            count: format.number(brand.count),
            spent: amounts(brand.totals),
          }))}
        />
        {sources.length > 0 && (
          <StatTable
            title={translate('sourceTitle')}
            columns={[
              translate('source'),
              translate('rolls'),
              translate('totalSpent'),
            ]}
            rows={sources.map((source) => ({
              key: source.key,
              name: source.name || translate('sourceNotRecorded'),
              count: format.number(source.count),
              spent: amounts(source.totals),
            }))}
          />
        )}
      </div>
    </div>
  );
}
