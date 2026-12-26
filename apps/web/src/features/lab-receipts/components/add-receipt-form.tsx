'use client';

import { useTranslations } from 'next-intl';

import {
  ReceiptForm,
  type ReceiptLabField,
} from '#/features/lab-receipts/components/receipt-form';
import { useAddReceiptForm } from '#/features/lab-receipts/hooks/use-add-receipt-form';

export function AddReceiptForm({ LabField }: { LabField: ReceiptLabField }) {
  const translate = useTranslations('labReceipts');
  return (
    <ReceiptForm
      heading={translate('add')}
      submitLabel={translate('add')}
      controller={useAddReceiptForm()}
      LabField={LabField}
    />
  );
}
