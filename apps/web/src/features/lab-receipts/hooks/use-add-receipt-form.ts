import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { ERROR_CODES, type LabReceipt } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

import { useReceiptFormState } from '#/features/lab-receipts/hooks/use-receipt-form-state';
import {
  createReceipt,
  editReceiptPath,
  LAB_RECEIPTS_PATH,
  receiptQuery,
  labReceiptsQuery,
} from '#/features/lab-receipts/queries/lab-receipts.apis';
import {
  EMPTY_RECEIPT_FORM,
  type ReceiptFormValues,
  toReceiptFields,
  toReceiptFormValues,
} from '#/features/lab-receipts/schema/receipt-form.schema';

import { ApiError } from '#/shared/lib/api-client';
import {
  type AddAttempt,
  decideAdd,
  handAddOver,
} from '#/shared/lib/form/add-handoff';
import { isSameForm } from '#/shared/lib/form/draft-merge';

export function useAddReceiptForm() {
  const translate = useTranslations('labReceipts');
  const router = useRouter();
  const queryClient = useQueryClient();
  const [draftId] = useState(() => crypto.randomUUID());
  const [navigating, startTransition] = useTransition();
  // What was sent without an answer: any of them may be what was saved.
  const [attempts, setAttempts] = useState<AddAttempt[]>([]);
  const { mutateAsync: create } = useMutation({
    mutationFn: createReceipt,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: labReceiptsQuery.queryKey }),
  });
  const state = useReceiptFormState(EMPTY_RECEIPT_FORM);
  const { form, setMessage } = state;
  const { isDirty, isSubmitting } = form.formState;

  function added() {
    toast.add({ title: translate('added'), type: 'success' });
    startTransition(() => router.replace(LAB_RECEIPTS_PATH));
  }

  // After a lost answer or ID_IN_USE. The ID was made for this draft, so an
  // existing receipt means the add succeeded (gear spec, Unconfirmed writes).
  async function confirmAdd(sent: AddAttempt[]) {
    let latest: LabReceipt;
    try {
      latest = await queryClient.fetchQuery({
        ...receiptQuery(draftId),
        staleTime: 0,
      });
    } catch {
      setAttempts(sent);
      setMessage({ text: translate('addUnconfirmed'), isError: true });
      return;
    }
    const draft = { ...form.getValues() };
    const decision = decideAdd(toReceiptFormValues(latest), sent, draft);
    if (decision.outcome === 'added') {
      added();
      return;
    }
    // Changed since it was sent, or found different: the Edit screen keeps both.
    handAddOver(draftId, {
      sent: decision.sent,
      draft,
      isChangedElsewhere: decision.isChangedElsewhere,
    });
    toast.add({ title: translate('added'), type: 'success' });
    startTransition(() => router.replace(editReceiptPath(draftId)));
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setMessage(null);
    const raw: ReceiptFormValues = { ...form.getValues() };
    const fields = toReceiptFields(
      values,
      await state.readKnownRollIds(values.rollIds)
    );
    const attempt = {
      raw,
      saved: toReceiptFormValues(fields as LabReceipt),
    };
    try {
      await create({ id: draftId, ...fields });
      // Typed while it was sent: kept, on the Edit screen.
      if (isSameForm(form.getValues(), raw)) added();
      else await confirmAdd([attempt]);
    } catch (error) {
      if (error instanceof ApiError && error.code !== ERROR_CODES.ID_IN_USE) {
        state.showRefusal(error);
        // A refused retry settles only itself: an earlier add can still apply.
        if (attempts.length > 0) await confirmAdd(attempts);
      } else {
        await confirmAdd([...attempts, attempt]);
      }
    }
  }, state.onInvalid);

  const isUnconfirmed = attempts.length > 0;

  return {
    ...state,
    hasUnsavedChanges: isDirty || isUnconfirmed,
    isSaving: isSubmitting || navigating,
    isUnconfirmed,
    onSubmit,
  };
}
