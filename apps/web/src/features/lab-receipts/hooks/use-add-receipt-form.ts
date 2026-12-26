import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { ERROR_CODES } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

import { useReceiptFormState } from '#/features/lab-receipts/hooks/use-receipt-form-state';
import {
  createReceipt,
  LAB_RECEIPTS_PATH,
  receiptQuery,
} from '#/features/lab-receipts/queries/lab-receipts.apis';
import {
  EMPTY_RECEIPT_FORM,
  toReceiptFields,
  toReceiptFormValues,
} from '#/features/lab-receipts/schema/receipt-form.schema';

import { ApiError } from '#/shared/lib/api-client';
import { labReceiptsQuery } from '#/shared/lib/lab-receipts-query';

export function useAddReceiptForm() {
  const translate = useTranslations('labReceipts');
  const router = useRouter();
  const queryClient = useQueryClient();
  const [draftId] = useState(() => crypto.randomUUID());
  const [navigating, startTransition] = useTransition();
  const [isUnconfirmed, setIsUnconfirmed] = useState(false);
  const { mutateAsync: create } = useMutation({
    mutationFn: createReceipt,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: labReceiptsQuery.queryKey }),
  });
  const state = useReceiptFormState(EMPTY_RECEIPT_FORM);
  const { form, setMessage, knownRollIds } = state;
  const { isDirty, isSubmitting } = form.formState;

  function added() {
    toast.add({ title: translate('added'), type: 'success' });
    startTransition(() => router.replace(LAB_RECEIPTS_PATH));
  }

  // The answer was lost: the receipt with the draft's ID is ours only if it holds what we sent.
  async function confirmAdd(fields: ReturnType<typeof toReceiptFields>) {
    try {
      const saved = await queryClient.fetchQuery({
        ...receiptQuery(draftId),
        staleTime: 0,
      });
      if (
        JSON.stringify(
          toReceiptFields(toReceiptFormValues(saved), undefined)
        ) === JSON.stringify(fields)
      ) {
        added();
        return;
      }
      setIsUnconfirmed(false);
      setMessage({ text: translate('idTaken'), isError: true });
    } catch {
      setIsUnconfirmed(true);
      setMessage({ text: translate('addUnconfirmed'), isError: true });
    }
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setMessage(null);
    const fields = toReceiptFields(values, knownRollIds);
    try {
      await create({ id: draftId, ...fields });
      setIsUnconfirmed(false);
      added();
    } catch (error) {
      if (error instanceof ApiError && error.code !== ERROR_CODES.ID_IN_USE) {
        state.showRefusal(error);
        return;
      }
      await confirmAdd(fields);
    }
  }, state.onInvalid);

  return {
    ...state,
    hasUnsavedChanges: isDirty || isUnconfirmed,
    isSaving: isSubmitting || navigating,
    isUnconfirmed,
    onSubmit,
  };
}
