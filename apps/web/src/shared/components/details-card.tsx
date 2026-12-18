import { useFormatter, useTranslations } from 'next-intl';
import { Fragment, type ReactNode } from 'react';

import { Card, CardContent } from '@roll-bound/ui/components/card';
import { formatIsoDate, fromIsoDate } from '@roll-bound/ui/lib/date';

/** English only; a screen in the person's language uses `useFormatDate`. */
export const formatDate = formatIsoDate;

/** A calendar day from "yyyy-mm-dd", written the way the person's language writes it. */
export function useFormatDate() {
  const format = useFormatter();
  return (isoDate: string) => {
    const date = fromIsoDate(isoDate);
    return date ? format.dateTime(date, { dateStyle: 'medium' }) : '';
  };
}

/** An amount in its currency, written the way the person's language writes it. */
export function useFormatPrice() {
  const format = useFormatter();
  return ({
    amount,
    currency,
  }: {
    amount: string | number;
    currency: string;
  }) => {
    try {
      return format.number(Number(amount), { style: 'currency', currency });
    } catch {
      // A code the platform doesn't know.
      return `${amount} ${currency}`;
    }
  };
}

/** A card with the same tinted heading band as the gear forms' sections. */
export function DetailsCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Card className="pt-0">
      <h2 className="border-b bg-muted/50 px-4 py-3 font-heading text-sm font-medium">
        {title}
      </h2>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

/** Label and value pairs; a missing value reads "Not recorded". */
export function DetailsList({ rows }: { rows: [string, ReactNode][] }) {
  const translate = useTranslations('common');
  return (
    <dl className="grid grid-cols-[12rem_1fr] gap-x-4 gap-y-3">
      {rows.map(([label, value]) => (
        <Fragment key={label}>
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 wrap-break-word">
            {value ?? (
              <span className="text-muted-foreground">
                {translate('notRecorded')}
              </span>
            )}
          </dd>
        </Fragment>
      ))}
    </dl>
  );
}
