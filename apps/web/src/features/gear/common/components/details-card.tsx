import { Fragment, type ReactNode } from 'react';

import { Card, CardContent } from '@roll-bound/ui/components/card';
import { fromIsoDate } from '@roll-bound/ui/lib/iso-date';

export const formatDate = (isoDate: string) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
    fromIsoDate(isoDate)
  );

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
  return (
    <dl className="grid grid-cols-[12rem_1fr] gap-x-4 gap-y-3">
      {rows.map(([label, value]) => (
        <Fragment key={label}>
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 wrap-break-word">
            {value ?? (
              <span className="text-muted-foreground">Not recorded</span>
            )}
          </dd>
        </Fragment>
      ))}
    </dl>
  );
}
