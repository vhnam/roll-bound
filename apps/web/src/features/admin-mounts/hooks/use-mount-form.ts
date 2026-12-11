import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';

import { ERROR_CODES } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

import { editMountPath } from '#/features/admin-mounts/constants/admin-mounts.constants';
import {
  type AdminMount,
  adminMountQuery,
  useCreateMountMutation,
  useUpdateMountMutation,
} from '#/features/admin-mounts/queries';
import {
  EMPTY_MOUNT_FORM,
  fieldErrorsOf,
  type MountFormValues,
  mountFormSchema,
  toMountBody,
  toMountFormValues,
} from '#/features/admin-mounts/schema/mount-form.schema';
import { ApiError, isNotFound } from '#/shared/lib/api-client';

export type SaveMessage = { text: string; isError: boolean };

const INVALID_MESSAGE = 'Not saved. Check the marked fields.';

/** The pieces both screens share: the form, the header message, and the api's refusals. */
function useMountFormState(defaultValues: MountFormValues) {
  const [message, setMessage] = useState<SaveMessage | null>(null);
  const form = useForm({
    resolver: zodResolver(mountFormSchema),
    defaultValues,
  });

  /** Shows the api's refusal: its field errors inline, or its reason. */
  function showRefusal(error: ApiError) {
    const fields = fieldErrorsOf(error.fields);
    fields.forEach(({ field, reason }, index) =>
      form.setError(field, { message: reason }, { shouldFocus: index === 0 })
    );
    setMessage({
      text: fields.length > 0 ? INVALID_MESSAGE : `Not saved. ${error.message}`,
      isError: true,
    });
  }

  return {
    form,
    message,
    setMessage,
    showRefusal,
    // A message describes the last save: the next change replaces it.
    onChange: () => setMessage(null),
    onInvalid: () => setMessage({ text: INVALID_MESSAGE, isError: true }),
  };
}

/** The Add mount screen: a client-made ID, so a retry after a lost response is safe. */
export function useAddMountForm() {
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
    toast.add({ title: `Added ${mount.name}.`, type: 'success' });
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
        text: `Couldn't confirm whether ${name} was saved. It may still be saved. Press Add mount to try again.`,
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
        ? ({ text: 'Unsaved changes', isError: false } as SaveMessage)
        : null),
    hasUnsavedChanges,
    isSaving: isSubmitting || navigating,
    onSubmit,
    onChange: state.onChange,
  };
}

/** The Edit mount screen: the form filled in, saved against the version it was loaded at. */
export function useEditMountForm(mount: AdminMount) {
  // The version the next save edits: a save moves it forward.
  const [version, setVersion] = useState(mount.version);
  const { mutateAsync: update } = useUpdateMountMutation();
  const state = useMountFormState(toMountFormValues(mount));
  const { form, message, setMessage } = state;
  const { isDirty, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setMessage(null);
    const body = toMountBody(values);
    try {
      const saved = await update({
        id: mount.id,
        ...body,
        expectedVersion: version,
      });
      setVersion(saved.version);
      // Clean, so leaving doesn't ask.
      form.reset(values);
      setMessage({ text: `Saved ${saved.name}.`, isError: false });
    } catch (error) {
      if (isNotFound(error)) {
        setMessage({
          text: `Not saved. ${mount.name} was deleted on another device.`,
          isError: true,
        });
      } else if (
        error instanceof ApiError &&
        error.code === ERROR_CODES.STALE_VERSION
      ) {
        setMessage({
          text: `Not saved. ${mount.name} was changed on another device. Reload the page to see the changes.`,
          isError: true,
        });
      } else if (error instanceof ApiError) {
        state.showRefusal(error);
      } else {
        // Saving again is safe: if the first save went through, the version check refuses the second.
        setMessage({
          text: `Couldn't confirm whether ${mount.name} was saved. Check your connection, then press Save changes again.`,
          isError: true,
        });
      }
    }
  }, state.onInvalid);

  return {
    form,
    status:
      message ??
      (isDirty
        ? ({ text: 'Unsaved changes', isError: false } as SaveMessage)
        : null),
    hasUnsavedChanges: isDirty,
    isSaving: isSubmitting,
    onSubmit,
    onChange: state.onChange,
  };
}

export type MountFormController = ReturnType<typeof useAddMountForm>;
