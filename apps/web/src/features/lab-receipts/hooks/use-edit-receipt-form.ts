import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { type BaseSyntheticEvent, useRef, useTransition } from 'react';

import type { LabReceipt } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

import { useLineSummary } from '#/features/lab-receipts/hooks/use-line-summary';
import { useReceiptFormState } from '#/features/lab-receipts/hooks/use-receipt-form-state';
import { useRollOptions } from '#/features/lab-receipts/hooks/use-roll-name';
import {
  LAB_RECEIPTS_PATH,
  receiptQuery,
  updateReceipt,
  labReceiptsQuery,
} from '#/features/lab-receipts/queries/lab-receipts.apis';
import {
  type ReceiptFormValues,
  toReceiptFields,
  toReceiptFormValues,
} from '#/features/lab-receipts/schema/receipt-form.schema';

import { useFormatDate } from '#/shared/components/details-card';
import { useEditSave } from '#/shared/hooks/use-edit-save';
import { dropAddHandoff, peekAddHandoff } from '#/shared/lib/form/add-handoff';
import { rollsQuery } from '#/shared/lib/rolls-query';

export function useEditReceiptForm(receipt: LabReceipt) {
  const translate = useTranslations('labReceipts');
  const formatDate = useFormatDate();
  const lineSummary = useLineSummary();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [navigating, startTransition] = useTransition();
  const { mutateAsync: update } = useMutation({
    mutationFn: updateReceipt,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: labReceiptsQuery.queryKey }),
  });
  const latestReceipt = useRef(receipt);
  const state = useReceiptFormState(toReceiptFormValues(receipt));
  const { form, setMessage, rolls } = state;
  const rollOptions = useRollOptions(rolls.data);
  const knownRollIds = useRef<ReadonlySet<string>>(undefined);
  const { isDirty, isSubmitting } = form.formState;
  const edit = useEditSave({
    item: receipt,
    noun: translate('noun'),
    title: () => translate('thisReceipt'),
    readHandoff: peekAddHandoff,
    dropHandoff: dropAddHandoff,
    form,
    toValues: toReceiptFormValues,
    toItem: (base, values) => ({
      ...base,
      ...toReceiptFields(values, knownRollIds.current),
    }),
    update: (item) =>
      update({
        id: item.id,
        ...toReceiptFields(toReceiptFormValues(item), undefined),
        expectedVersion: item.version,
      }),
    fetchLatest: async (id) => {
      const [latest] = await Promise.all([
        queryClient.fetchQuery({ ...receiptQuery(id), staleTime: 0 }),
        // Another device may have linked a new roll: a stale list would hide it.
        queryClient.prefetchQuery({ ...rollsQuery, staleTime: 0 }),
      ]);
      latestReceipt.current = latest;
      return latest;
    },
    groupsOf: () => [['amount', 'currency']],
    describe: (field, value) => {
      const namesOf = (ids: string[]) =>
        rollOptions(ids)
          .map((option) => option.label)
          .join(', ');
      if (field === 'rollIds')
        return namesOf(value as string[]) || translate('none');
      if (field === 'lines')
        return (
          (value as ReceiptFormValues['lines'])
            .map((line) => lineSummary(line, namesOf(line.rollIds)))
            .join('; ') || translate('none')
        );
      if (field === 'labId')
        return value
          ? (latestReceipt.current.labName ?? translate('none'))
          : translate('none');
      if (field === 'date' && value) return formatDate(value as string);
      return (value as string) || translate('none');
    },
    onSaved: () => {
      toast.add({ title: translate('saved'), type: 'success' });
      startTransition(() => router.replace(LAB_RECEIPTS_PATH));
    },
    onRefused: state.showRefusal,
    setMessage,
  });
  // Built on submit: the handler writes a ref, which a render must not reach.
  const onSubmit = (event?: BaseSyntheticEvent) =>
    form.handleSubmit(async (values) => {
      setMessage(null);
      knownRollIds.current = await state.readKnownRollIds(values.rollIds);
      await edit.save(values);
    }, state.onInvalid)(event);

  return {
    ...state,
    edit,
    isUnconfirmed: edit.isUnconfirmed,
    isSaveBlocked: edit.isBlocked,
    isSending: edit.isSending,
    hasUnsavedChanges: !edit.isDeleted && (isDirty || edit.isUnconfirmed),
    isSaving: isSubmitting || navigating,
    onSubmit,
  };
}
