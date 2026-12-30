import { useTranslations } from 'next-intl';

import type { LabReceiptLine } from '@roll-bound/contracts';

import type { ReceiptFormValues } from '#/features/lab-receipts/schema/receipt-form.schema';

/** A line in words, for another device's value. A discount reads as a reduction. */
export function useLineSummary() {
  const translate = useTranslations('labReceipts');
  return (line: ReceiptFormValues['lines'][number], rolls: string) => {
    let text = translate(
      line.type === 'discount' ? 'discountSummary' : 'lineSummary',
      {
        type: line.type
          ? translate(`lineTypes.${line.type as LabReceiptLine['type']}`)
          : '',
        amount: line.amount,
      }
    );
    if (line.title)
      text = translate('lineWithTitle', { title: line.title, line: text });
    if (line.description)
      text = translate('lineWithDescription', {
        line: text,
        description: line.description,
      });
    return rolls ? translate('lineWithRolls', { line: text, rolls }) : text;
  };
}
