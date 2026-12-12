import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import {
  fieldErrorsOf,
  type MountFormValues,
  mountFormSchema,
} from '#/features/gear/mounts/schema/mount-form.schema';

import type { ApiError } from '#/shared/lib/api-client';

export type SaveMessage = { text: string; isError: boolean };

const INVALID_MESSAGE = 'Not saved. Check the marked fields.';

/** The pieces both screens share: the form, the header message, and the api's refusals. */
export function useMountFormState(defaultValues: MountFormValues) {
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
