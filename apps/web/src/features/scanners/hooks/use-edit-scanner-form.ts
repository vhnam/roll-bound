import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import type { Scanner } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

import { useScannerFormState } from '#/features/scanners/hooks/use-scanner-form-state';
import { useScannerStatus } from '#/features/scanners/hooks/use-scanner-status';
import {
  useScannerWorkspace,
  workspaceScannerQuery,
} from '#/features/scanners/hooks/use-scanner-workspace';
import {
  toScannerFields,
  toScannerFormValues,
} from '#/features/scanners/schema/scanner-form.schema';

import { useEditSave } from '#/shared/hooks/use-edit-save';

export function useEditScannerForm(scanner: Scanner) {
  const translate = useTranslations('scanners');
  const router = useRouter();
  const queryClient = useQueryClient();
  const workspace = useScannerWorkspace();
  const statusActions = useScannerStatus();
  const isStatusPending = statusActions.isPending(scanner.id);
  const [navigating, startTransition] = useTransition();
  const { mutateAsync: update } = useMutation({
    mutationFn: workspace.updateScanner,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: workspace.queryKey }),
  });
  const state = useScannerFormState(toScannerFormValues(scanner));
  const { form, setMessage } = state;
  const { isDirty, isSubmitting } = form.formState;
  const edit = useEditSave({
    item: scanner,
    noun: translate('noun'),
    title: (item) => item.name,
    form,
    toValues: toScannerFormValues,
    toItem: (base, values) => ({ ...base, ...toScannerFields(values) }),
    update: (item) =>
      update({
        id: item.id,
        ...toScannerFields(toScannerFormValues(item)),
        status: item.status,
        expectedVersion: item.version,
      }),
    fetchLatest: (id) =>
      queryClient.fetchQuery(workspaceScannerQuery(workspace, id)),
    groupsOf: () => [],
    describe: (_field, value) =>
      typeof value === 'string'
        ? value || translate('notRecorded')
        : JSON.stringify(value),
    onSaved: () => {
      toast.add({ title: translate('saved'), type: 'success' });
      startTransition(() => router.replace(workspace.listPath));
    },
    onRefused: state.showRefusal,
    setMessage,
  });
  const onSubmit = form.handleSubmit(async (values) => {
    setMessage(null);
    await edit.save(values);
  }, state.onInvalid);
  const hasUnsavedChanges = !edit.isDeleted && (isDirty || edit.isUnconfirmed);
  const isBusy =
    isSubmitting || navigating || edit.isSending || isStatusPending;
  const canDiscardChanges =
    isDirty && !isBusy && !edit.isUnconfirmed && !edit.isBlocked;

  return {
    ...state,
    statusActions,
    canChangeStatus: !hasUnsavedChanges && !isBusy && !edit.isBlocked,
    canDiscardChanges,
    discardChanges: () => {
      if (!canDiscardChanges) return;
      form.reset(toScannerFormValues(scanner));
      setMessage(null);
    },
    edit,
    isUnconfirmed: edit.isUnconfirmed,
    isSaveBlocked: edit.isBlocked || isStatusPending,
    isSending: edit.isSending || isStatusPending,
    hasUnsavedChanges,
    isSaving: isSubmitting || navigating,
    onSubmit,
  };
}
