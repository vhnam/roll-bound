import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ERROR_CODES } from '@roll-bound/contracts';

import {
  type SaveMessage,
  useMountFormState,
} from '#/features/gear/mounts/hooks/use-mount-form-state';
import {
  type AdminMount,
  useUpdateMountMutation,
} from '#/features/gear/mounts/queries';
import {
  toMountBody,
  toMountFormValues,
} from '#/features/gear/mounts/schema/mount-form.schema';

import { ApiError, isNotFound } from '#/shared/lib/api-client';

/** The Edit mount screen: the form filled in, saved against the version it was loaded at. */
export function useEditMountForm(mount: AdminMount) {
  const translate = useTranslations('mounts');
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
      setMessage({
        text: translate('saved', { name: saved.name }),
        isError: false,
      });
    } catch (error) {
      if (isNotFound(error)) {
        setMessage({
          text: translate('deletedElsewhere', { name: mount.name }),
          isError: true,
        });
      } else if (
        error instanceof ApiError &&
        error.code === ERROR_CODES.STALE_VERSION
      ) {
        setMessage({
          text: translate('changedElsewhere', { name: mount.name }),
          isError: true,
        });
      } else if (error instanceof ApiError) {
        state.showRefusal(error);
      } else {
        // Saving again is safe: if the first save went through, the version check refuses the second.
        setMessage({
          text: translate('saveUnconfirmed', { name: mount.name }),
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
        ? ({ text: translate('unsaved'), isError: false } as SaveMessage)
        : null),
    hasUnsavedChanges: isDirty,
    isSaving: isSubmitting,
    onSubmit,
    onChange: state.onChange,
  };
}
