import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { type SubmitHandler, useForm } from 'react-hook-form';

import {
  type CameraFormValues,
  cameraFormSchema,
  fieldErrorsOf,
} from '#/features/gear/cameras/schema/camera-form.schema';
import {
  SESSION_ENDED_MESSAGE,
  type SaveMessage,
} from '#/features/gear/common';
import { useMounts } from '#/features/gear/mounts';

import { type ApiError, isSessionEnded } from '#/shared/lib/api-client';

export type { SaveMessage };

const INVALID_MESSAGE = 'Not saved. Check the marked fields.';

/**
 * What Add camera and Edit camera share: the form, the mounts, the header message,
 * and the schema's checks before a save.
 */
export function useCameraFormSave(
  defaultValues: CameraFormValues,
  save: SubmitHandler<CameraFormValues>
) {
  const [message, setMessage] = useState<SaveMessage | null>(null);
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
    () => setMessage({ text: INVALID_MESSAGE, isError: true })
  );

  /** Shows the api's refusal: its field errors inline, or its reason. */
  function showRefusal(error: ApiError) {
    if (isSessionEnded(error)) {
      setMessage(SESSION_ENDED_MESSAGE);
      return;
    }
    const fields = fieldErrorsOf(error.fields);
    // A removed mount must drop out of the choices before the next save.
    if (error.fields?.mountId) void mounts.refetch();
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
