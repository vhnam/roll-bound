'use client';

import { useQueryClient } from '@tanstack/react-query';
import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import type { LabReceipt } from '@roll-bound/contracts';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@roll-bound/ui/components/alert-dialog';
import { Button } from '@roll-bound/ui/components/button';
import { Spinner } from '@roll-bound/ui/components/spinner';

import {
  deleteReceipt,
  receiptQuery,
  labReceiptsQuery,
} from '#/features/lab-receipts/queries/lab-receipts.apis';

import {
  type ActionResult,
  useConfirmedAction,
} from '#/shared/hooks/use-confirmed-action';
import { useErrorMessage } from '#/shared/hooks/use-error-message';

/** Asks before a receipt is deleted. Mount it while it is open. */
export function ReceiptDeleteDialog({
  receipt,
  onClose,
  onDeleted,
}: {
  receipt: LabReceipt;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const translate = useTranslations('labReceipts.delete');
  const errorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const [target, setTarget] = useState(receipt);
  const [notice, setNotice] = useState('');
  const action = useConfirmedAction({
    version: target.version,
    read: () =>
      queryClient.fetchQuery({ ...receiptQuery(target.id), staleTime: 0 }),
    goneMeansSaved: true,
  });
  const refresh = () =>
    queryClient.invalidateQueries({
      queryKey: labReceiptsQuery.queryKey,
      exact: true,
    });

  async function conclude(result: ActionResult<LabReceipt>) {
    if (result.outcome === 'saved') {
      onDeleted?.();
      onClose();
      await refresh();
    } else if (result.outcome === 'changed') {
      setTarget(result.latest);
      setNotice(translate('changed'));
      await refresh();
    } else if (result.outcome === 'refused')
      setNotice(errorMessage(result.error));
    else setNotice(translate('unconfirmed'));
  }

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !action.pending) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{translate('title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {translate('description')}
          </AlertDialogDescription>
          {notice && (
            <p role="alert" className="text-xs">
              {notice}
            </p>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={action.pending}>
            {translate(action.uncertain ? 'close' : 'cancel')}
          </AlertDialogCancel>
          {action.uncertain ? (
            <Button
              disabled={action.pending}
              onClick={async () => void conclude(await action.check())}
            >
              {translate('checkAgain')}
            </Button>
          ) : (
            <Button
              variant="destructive"
              disabled={action.pending}
              aria-label={action.pending ? translate('deleting') : undefined}
              onClick={async () =>
                void conclude(await action.run(() => deleteReceipt(target)))
              }
            >
              {/* Both share one cell, so the width holds. */}
              <span className="grid justify-items-center">
                <span
                  className={cn(
                    'col-start-1 row-start-1',
                    action.pending && 'invisible'
                  )}
                >
                  {translate('delete')}
                </span>
                <Spinner
                  aria-hidden
                  className={cn(
                    'col-start-1 row-start-1 self-center',
                    !action.pending && 'invisible'
                  )}
                />
              </span>
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
