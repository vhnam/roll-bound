import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import {
  labFieldErrors,
  labFormSchema,
  type LabFormValues,
} from '#/features/labs/schema/lab-form.schema';

import {
  type SaveMessage,
  SESSION_ENDED_MESSAGE,
} from '#/shared/hooks/use-edit-save';
import { type ApiError, isSessionEnded } from '#/shared/lib/api-client';

const CHECK_FIELDS: SaveMessage = {
  text: 'Not saved. Check the marked fields.',
  isError: true,
};

export function useLabFormState(defaultValues: LabFormValues) {
  const [message, setMessage] = useState<SaveMessage | null>(null);
  const form = useForm<LabFormValues>({
    resolver: zodResolver(labFormSchema),
    defaultValues,
  });

  function showRefusal(error: ApiError) {
    if (isSessionEnded(error)) {
      setMessage(SESSION_ENDED_MESSAGE);
      return;
    }
    const fields = labFieldErrors(error.fields);
    fields.forEach(({ field, reason }, index) =>
      form.setError(field, { message: reason }, { shouldFocus: index === 0 })
    );
    setMessage(
      fields.length
        ? CHECK_FIELDS
        : { text: `Not saved. ${error.message}`, isError: true }
    );
  }

  return {
    form,
    message,
    setMessage,
    showRefusal,
    onChange: () => setMessage(null),
    onInvalid: () => setMessage(CHECK_FIELDS),
  };
}
