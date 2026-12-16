import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { ERROR_CODES, type Lab, type LabFields } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

import { useLabFormState } from '#/features/labs/hooks/use-lab-form-state';
import {
  useLabWorkspace,
  workspaceLabQuery,
} from '#/features/labs/hooks/use-lab-workspace';
import {
  EMPTY_LAB_FORM,
  toLabFields,
  toLabFormValues,
} from '#/features/labs/schema/lab-form.schema';

import { ApiError } from '#/shared/lib/api-client';

export function useAddLabForm(returnToRoll?: string) {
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
    toast.add({ title: `${lab.name} was added.`, type: 'success' });
    startTransition(() =>
      router.replace(
        returnToRoll
          ? `${returnToRoll}?resumeRoll=1&labId=${encodeURIComponent(lab.id)}`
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
      const sent: Lab = {
        ...fields,
        id: draftId,
        scope: workspace.rules.scope,
        status: 'active',
        version: 1,
      };
      if (
        saved.scope === workspace.rules.scope &&
        JSON.stringify(toLabFormValues(saved)) ===
          JSON.stringify(toLabFormValues(sent))
      ) {
        added(saved);
        return;
      }
      setIsUnconfirmed(false);
      setMessage({
        text: 'That ID belongs to another lab. Reload and try again.',
        isError: true,
      });
    } catch {
      setIsUnconfirmed(true);
      setMessage({
        text: `Could not confirm whether this lab was saved. It may still be saved. Press ${workspace.addLabel} to try again.`,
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
