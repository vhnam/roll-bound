import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { ERROR_CODES, type Lab, type LabFields } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

import { useLabFormState } from '#/features/labs/hooks/use-lab-form-state';
import {
  useLabText,
  useLabWorkspace,
  workspaceLabQuery,
} from '#/features/labs/hooks/use-lab-workspace';
import {
  EMPTY_LAB_FORM,
  toLabFields,
  toLabFormValues,
} from '#/features/labs/schema/lab-form.schema';

import { ApiError } from '#/shared/lib/api-client';
import { returnUrl } from '#/shared/lib/form/return-draft';

export function useAddLabForm(returnToRoll?: string) {
  const translate = useTranslations('labs');
  const { addLabel } = useLabText();
  const router = useRouter();
  const workspace = useLabWorkspace();
  const queryClient = useQueryClient();
  const [draftId] = useState(() => crypto.randomUUID());
  const [navigating, startTransition] = useTransition();
  const [isUnconfirmed, setIsUnconfirmed] = useState(false);
  const { mutateAsync: create } = useMutation({
    mutationFn: workspace.createLab,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: workspace.queryKey }),
  });
  const state = useLabFormState(EMPTY_LAB_FORM);
  const { form, setMessage } = state;
  const { isDirty, isSubmitting } = form.formState;

  function added(lab: Lab) {
    toast.add({
      title: translate('added', { name: lab.name }),
      type: 'success',
    });
    startTransition(() =>
      router.replace(
        returnToRoll
          ? returnUrl(returnToRoll, { labId: lab.id })
          : workspace.savedPath(lab.id)
      )
    );
  }

  // The answer was lost: the lab with the draft's ID is ours only if it holds what we sent.
  async function confirmAdd(fields: LabFields) {
    try {
      const saved = await queryClient.fetchQuery(
        workspaceLabQuery(workspace, draftId)
      );
      if (
        saved.scope === workspace.rules.scope &&
        JSON.stringify(toLabFields(toLabFormValues(saved))) ===
          JSON.stringify(fields)
      ) {
        added(saved);
        return;
      }
      setIsUnconfirmed(false);
      setMessage({
        text: translate('idTaken'),
        isError: true,
      });
    } catch {
      setIsUnconfirmed(true);
      setMessage({
        text: translate('addUnconfirmed', { action: addLabel }),
        isError: true,
      });
    }
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setMessage(null);
    const fields = toLabFields(values);
    try {
      added(await create({ id: draftId, ...fields }));
      setIsUnconfirmed(false);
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
