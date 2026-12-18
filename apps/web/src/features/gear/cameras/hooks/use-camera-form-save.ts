import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { type SubmitHandler, useForm } from 'react-hook-form';

import {
  type CameraFormValues,
  cameraFormSchema,
  fieldErrorsOf,
} from '#/features/gear/cameras/schema/camera-form.schema';
import { reasonKey, type SaveMessage } from '#/features/gear/common';
import { useMounts } from '#/features/gear/mounts';

import { useSaveMessages } from '#/shared/hooks/use-edit-save';
import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { useFieldMessage } from '#/shared/hooks/use-field-message';
import { type ApiError, isSessionEnded } from '#/shared/lib/api-client';

export type { SaveMessage };

/**
 * What Add camera and Edit camera share: the form, the mounts, the header message,
 * and the schema's checks before a save.
 */
export function useCameraFormSave(
  defaultValues: CameraFormValues,
  save: SubmitHandler<CameraFormValues>
) {
  const [message, setMessage] = useState<SaveMessage | null>(null);
  const saveMessages = useSaveMessages();
  const errorMessage = useErrorMessage();
  const fieldMessage = useFieldMessage();
  const mounts = useMounts();
  const form = useForm({
    resolver: zodResolver(cameraFormSchema),
    // Checked on leaving a field, then as it's typed.
    mode: 'onTouched',
    defaultValues,
  });

  const onSubmit = form.handleSubmit(
    async (values) => {
      setMessage(null);
      await save(values);
    },
    () => setMessage(saveMessages.checkFields)
  );

  /** Shows the api's refusal: its field errors inline, or its reason. */
  function showRefusal(error: ApiError) {
    if (isSessionEnded(error)) {
      setMessage(saveMessages.sessionEnded);
      return;
    }
    const fields = fieldErrorsOf(error.fields);
    // A removed mount must drop out of the choices before the next save.
    if (error.fields?.mountId) void mounts.refetch();
    fields.forEach(({ field, reason }, index) =>
      form.setError(
        field,
        { message: fieldMessage(reasonKey(reason)) },
        { shouldFocus: index === 0 }
      )
    );
    setMessage(
      fields.length > 0
        ? saveMessages.checkFields
        : saveMessages.refused(errorMessage(error))
    );
  }

  return {
    form,
    mounts,
    message,
    setMessage,
    showRefusal,
    onSubmit,
    // A message describes the last save: the next change replaces it.
    onChange: () => setMessage(null),
  };
}

export type CameraForm = ReturnType<typeof useCameraFormSave>['form'];
