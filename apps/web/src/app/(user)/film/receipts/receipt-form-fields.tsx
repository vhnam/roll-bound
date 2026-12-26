'use client';

import { useTranslations } from 'next-intl';

import {
  AddReceiptForm,
  EditReceiptForm,
  type ReceiptLabField,
} from '#/features/lab-receipts';
import { LabChoiceField } from '#/features/labs';

const ReceiptLab: ReceiptLabField = (props) => {
  const translate = useTranslations('labReceipts');
  return (
    <LabChoiceField
      {...props}
      name="labId"
      label={translate('lab')}
      noneLabel={translate('noLab')}
    />
  );
};

export function AddReceipt() {
  return <AddReceiptForm LabField={ReceiptLab} />;
}

export function EditReceipt({ id }: { id: string }) {
  return <EditReceiptForm id={id} LabField={ReceiptLab} />;
}
