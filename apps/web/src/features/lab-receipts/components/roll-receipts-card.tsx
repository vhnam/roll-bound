'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import type { FilmRoll } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';

import {
  editReceiptPath,
  labReceiptsQuery,
} from '#/features/lab-receipts/queries/lab-receipts.apis';

import {
  DetailsCard,
  DetailsList,
  useFormatDate,
  useFormatPrice,
} from '#/shared/components/details-card';

export function RollReceiptsCard({ roll }: { roll: FilmRoll }) {
  const translate = useTranslations('labReceipts');
  const formatDate = useFormatDate();
  const formatPrice = useFormatPrice();
  const query = useQuery(labReceiptsQuery);
  const receipts = (query.data ?? []).filter((receipt) =>
    receipt.rollIds.includes(roll.id)
  );
  // Without any list, the roll may have receipts: say that they did not load.
  const loadFailed = query.isError && !query.data;
  if (!loadFailed && receipts.length === 0) return null;
  return (
    <DetailsCard title={translate('title')}>
      {loadFailed && (
        <p role="alert">
          {translate('loadFailed')}{' '}
          <Button variant="link" onClick={() => void query.refetch()}>
            {translate('retry')}
          </Button>
        </p>
      )}
      <ul className="flex flex-col divide-y">
        {receipts.map((receipt) => (
          <li
            key={receipt.id}
            className="flex flex-col items-start gap-3 py-3 first:pt-0 last:pb-0"
          >
            <DetailsList
              rows={[
                [translate('date'), receipt.date && formatDate(receipt.date)],
                [
                  translate('lab'),
                  receipt.labName &&
                    (receipt.labStatus === 'archived'
                      ? `${receipt.labName} (${translate('archived')})`
                      : receipt.labName),
                ],
                [translate('orderCode'), receipt.orderCode],
                [
                  translate('receiptTotal'),
                  <span key="total" className="font-mono">
                    {formatPrice(receipt.total)}
                  </span>,
                ],
              ]}
            />
            <Link
              href={editReceiptPath(receipt.id)}
              className="underline underline-offset-4"
            >
              {translate('edit')}
            </Link>
          </li>
        ))}
      </ul>
    </DetailsCard>
  );
}
