import { useState } from 'react';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

import {
  type SaveMessage,
  SESSION_ENDED_MESSAGE,
} from '#/shared/hooks/use-edit-save';
import { type ApiError, isSessionEnded } from '#/shared/lib/api-client';

const CHECK_FIELDS: SaveMessage = {
  text: 'Not saved. Check the marked fields.',
  isError: true,
};

/**
 * The message above a full-screen form, and how a refused save shows on it:
 * `fieldErrors` maps the api's field paths to the form's fields.
 */
export function useFormSaveMessage<Values extends FieldValues, Context, Output>(
  form: UseFormReturn<Values, Context, Output>,
  fieldErrors: (
    fields: Record<string, string> | undefined
  ) => { field: Path<Values>; reason: string }[]
) {
  const [message, setMessage] = useState<SaveMessage | null>(null);

  function showRefusal(error: ApiError) {
    if (isSessionEnded(error)) {
      setMessage(SESSION_ENDED_MESSAGE);
      return;
    }
    const fields = fieldErrors(error.fields);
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
    message,
    setMessage,
    showRefusal,
    onChange: () => setMessage(null),
    onInvalid: () => setMessage(CHECK_FIELDS),
  };
}
