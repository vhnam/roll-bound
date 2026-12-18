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

// shortcut: common currencies only, Intl has no currency-to-country table; others
// (and the euro, which many countries share) follow the viewer's locale. Add codes as needed.
const CURRENCY_LOCALES: Record<string, string> = {
  USD: 'en-US',
  GBP: 'en-GB',
  JPY: 'ja-JP',
  VND: 'vi-VN',
  CAD: 'en-CA',
  AUD: 'en-AU',
  NZD: 'en-NZ',
  CNY: 'zh-CN',
  HKD: 'zh-HK',
  TWD: 'zh-TW',
  KRW: 'ko-KR',
  INR: 'en-IN',
  CHF: 'de-CH',
  SGD: 'en-SG',
  THB: 'th-TH',
  IDR: 'id-ID',
  MYR: 'ms-MY',
  PHP: 'en-PH',
  BRL: 'pt-BR',
  MXN: 'es-MX',
  SEK: 'sv-SE',
  NOK: 'nb-NO',
  DKK: 'da-DK',
  PLN: 'pl-PL',
  CZK: 'cs-CZ',
};

/** An amount in its currency, written the way that currency's country writes it. */
export function formatPrice({
  amount,
  currency,
}: {
  amount: string | number;
  currency: string;
}) {
  try {
    return new Intl.NumberFormat(CURRENCY_LOCALES[currency], {
      style: 'currency',
      currency,
    }).format(Number(amount));
  } catch {
    // A code the platform doesn't know.
    return `${amount} ${currency}`;
  }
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
