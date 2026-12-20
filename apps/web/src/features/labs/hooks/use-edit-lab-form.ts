import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import type {
  CountryCode,
  FilmProcess,
  Lab,
  StillFilmFormat,
} from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

import { countryName } from '#/features/labs/constants/labs.constants';
import { useLabFormState } from '#/features/labs/hooks/use-lab-form-state';
import { useLabStatus } from '#/features/labs/hooks/use-lab-status';
import {
  useLabWorkspace,
  workspaceLabQuery,
} from '#/features/labs/hooks/use-lab-workspace';
import {
  toLabFields,
  toLabFormValues,
} from '#/features/labs/schema/lab-form.schema';

import { useEditSave } from '#/shared/hooks/use-edit-save';
import { useLabels } from '#/shared/hooks/use-labels';

export function useEditLabForm(lab: Lab) {
  const translate = useTranslations('labs');
  const locale = useLocale();
  const labels = useLabels();
  const router = useRouter();
  const queryClient = useQueryClient();
  const workspace = useLabWorkspace();
  const statusActions = useLabStatus();
  const isStatusPending = statusActions.isPending(lab.id);
  const [navigating, startTransition] = useTransition();
  const { mutateAsync: update } = useMutation({
    mutationFn: workspace.updateLab,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: workspace.queryKey }),
  });
  const state = useLabFormState(toLabFormValues(lab));
  const { form, setMessage } = state;
  const { isDirty, isSubmitting } = form.formState;
  const edit = useEditSave({
    item: lab,
    noun: translate('noun'),
    title: (item) => item.name,
    form,
    toValues: toLabFormValues,
    toItem: (base, values) => ({ ...base, ...toLabFields(values) }),
    update: (item) =>
      update({
        id: item.id,
        ...toLabFields(toLabFormValues(item)),
        status: item.status,
        expectedVersion: item.version,
      }),
    fetchLatest: (id) =>
      queryClient.fetchQuery(workspaceLabQuery(workspace, id)),
    groupsOf: () => [],
    describe: (field, value) => {
      if (Array.isArray(value)) {
        const label =
          field === 'filmFormats'
            ? (code: string) => labels.stillFormat(code as StillFilmFormat)
            : (code: string) => labels.process(code as FilmProcess);
        return value.map(label).join(', ') || translate('notRecorded');
      }
      const text = String(value);
      if (!text) return translate('notRecorded');
      if (field === 'country') return countryName(text as CountryCode, locale);
      if (field === 'operatingStatus')
        return translate(`operating.${text as Lab['operatingStatus']}`);
      if (field === 'pushPull' || field === 'scanning') {
        const answers = {
          yes: translate('answerYes'),
          no: translate('answerNo'),
          unknown: translate('answerUnknown'),
        };
        return answers[text as keyof typeof answers];
      }
      return text;
    },
    onSaved: (saved) => {
      toast.add({ title: translate('saved'), type: 'success' });
      startTransition(() => router.replace(workspace.savedPath(saved.id)));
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
      form.reset(toLabFormValues(lab));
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
