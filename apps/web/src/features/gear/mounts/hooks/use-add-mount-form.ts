import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { ERROR_CODES } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

import { editMountPath } from '#/features/gear/mounts/constants/mounts.constants';
import {
  type SaveMessage,
  useMountFormState,
} from '#/features/gear/mounts/hooks/use-mount-form-state';
import {
  type AdminMount,
  adminMountQuery,
  useCreateMountMutation,
} from '#/features/gear/mounts/queries';
import {
  EMPTY_MOUNT_FORM,
  toMountBody,
} from '#/features/gear/mounts/schema/mount-form.schema';

import { ApiError } from '#/shared/lib/api-client';

/** The Add mount screen: a client-made ID, so a retry after a lost response is safe. */
export function useAddMountForm() {
  const translate = useTranslations('mounts');
  const router = useRouter();
  const queryClient = useQueryClient();
  // Busy until the Edit screen renders, not only until the api answers.
  const [navigating, startTransition] = useTransition();
  const [draftId] = useState(() => crypto.randomUUID());
  const [isUnconfirmed, setIsUnconfirmed] = useState(false);
  const { mutateAsync: create } = useCreateMountMutation();
  const state = useMountFormState(EMPTY_MOUNT_FORM);
  const { form, message, setMessage } = state;
  const { isDirty, isSubmitting } = form.formState;

  function added(mount: AdminMount) {
    toast.add({
      title: translate('added', { name: mount.name }),
      type: 'success',
    });
    startTransition(() => router.replace(editMountPath(mount.id)));
  }

  // After a lost response or ID_IN_USE: the ID was made for this draft, so an
  // existing mount means the add succeeded. A 404 proves nothing: the add can still commit.
  async function confirmAdd(name: string) {
    try {
      added(await queryClient.fetchQuery(adminMountQuery(draftId)));
    } catch {
      setIsUnconfirmed(true);
      setMessage({
        text: translate('addUnconfirmed', { name }),
        isError: true,
      });
    }
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setMessage(null);
    const body = toMountBody(values);
    try {
      added(await create({ id: draftId, ...body }));
    } catch (error) {
      if (error instanceof ApiError && error.code !== ERROR_CODES.ID_IN_USE) {
        state.showRefusal(error);
      } else {
        await confirmAdd(body.name);
      }
    }
  }, state.onInvalid);

  // While an add is unconfirmed the form is never clean.
  const hasUnsavedChanges = isDirty || isUnconfirmed;
  return {
    form,
    status:
      message ??
      (hasUnsavedChanges
        ? ({ text: translate('unsaved'), isError: false } as SaveMessage)
        : null),
    hasUnsavedChanges,
    isSaving: isSubmitting || navigating,
    onSubmit,
    onChange: state.onChange,
  };
}
