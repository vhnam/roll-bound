import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { type SubmitHandler, useForm } from 'react-hook-form';

import { mountFormatError } from '@/features/gear/cameras/lib/camera-inventory';
import {
  type CameraFormValues,
  cameraFormSchema,
  fieldErrorsOf,
} from '@/features/gear/cameras/schema/camera-form.schema';
import { useActiveMounts } from '@/features/gear/mounts';
import type { ApiError } from '@/shared/lib/api-client';

export type SaveMessage = { text: string; isError: boolean };

const INVALID_MESSAGE = 'Not saved. Check the marked fields.';

/**
 * What Add camera and Edit camera share: the form, the mounts, the header message,
 * and the checks before a save (the schema's, then the mount against the format).
 */
export function useCameraFormSave(
  defaultValues: CameraFormValues,
  currentMountId: string | null,
  save: SubmitHandler<CameraFormValues>
) {
  const [message, setMessage] = useState<SaveMessage | null>(null);
  const mounts = useActiveMounts(currentMountId);
  const form = useForm({
    resolver: zodResolver(cameraFormSchema),
    defaultValues,
  });

  const onSubmit = form.handleSubmit(
    async (values) => {
      setMessage(null);
      const mountError =
        values.lensType === 'interchangeable'
          ? mountFormatError(mounts.data, values.mountId, values.format)
          : null;
      if (mountError) {
        form.setError(
          'mountId',
          { message: mountError },
          { shouldFocus: true }
        );
        setMessage({ text: INVALID_MESSAGE, isError: true });
        return;
      }
      await save(values);
    },
    () => setMessage({ text: INVALID_MESSAGE, isError: true })
  );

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
