'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { LabReceipt } from '@roll-bound/contracts';
import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import { ReceiptDeleteDialog } from '#/features/lab-receipts/components/receipt-delete-dialog';
import {
  ReceiptForm,
  type ReceiptLabField,
} from '#/features/lab-receipts/components/receipt-form';
import { useEditReceiptForm } from '#/features/lab-receipts/hooks/use-edit-receipt-form';
import {
  LAB_RECEIPTS_PATH,
  receiptQuery,
} from '#/features/lab-receipts/queries/lab-receipts.apis';

import { isNotFound } from '#/shared/lib/api-client';

export function EditReceiptForm({
  id,
  LabField,
}: {
  id: string;
  LabField: ReceiptLabField;
}) {
  const translate = useTranslations('labReceipts');
  const query = useQuery({
    ...receiptQuery(id),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  if (query.data)
    return <LoadedReceiptForm receipt={query.data} LabField={LabField} />;
  if (query.isPending) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={translate('loadingOne')}
        className="flex flex-col gap-4 p-8"
      >
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  const isGone = isNotFound(query.error);
  return (
    <div className="p-8">
      <Alert variant="destructive">
        <AlertDescription>
          {translate(isGone ? 'notFound' : 'loadOneFailed')}
        </AlertDescription>
        <AlertAction>
          {isGone ? (
            <Link
              href={LAB_RECEIPTS_PATH}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              {translate('back')}
            </Link>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={query.isRefetching}
              onClick={() => void query.refetch()}
            >
              {translate('retry')}
            </Button>
          )}
        </AlertAction>
      </Alert>
    </div>
  );
}

function LoadedReceiptForm({
  receipt,
  LabField,
}: {
  receipt: LabReceipt;
  LabField: ReceiptLabField;
}) {
  const translate = useTranslations('labReceipts');
  const router = useRouter();
  const controller = useEditReceiptForm(receipt);
  const [isDeleting, setIsDeleting] = useState(false);
  return (
    <ReceiptForm
      heading={translate('edit')}
      submitLabel={translate('saveChanges')}
      controller={controller}
      LabField={LabField}
      currentLabId={receipt.labId}
      headerActions={
        <Button
          type="button"
          variant="destructive"
          disabled={controller.isSaving || controller.edit.isDeleted}
          onClick={() => setIsDeleting(true)}
        >
          {translate('delete.delete')}
        </Button>
      }
    >
      {isDeleting && (
        <ReceiptDeleteDialog
          receipt={receipt}
          onClose={() => setIsDeleting(false)}
          onDeleted={() => router.replace(LAB_RECEIPTS_PATH)}
        />
      )}
    </ReceiptForm>
  );
}
