import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

import type { SaveMessage } from '#/shared/hooks/use-edit-save';
import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { useSaveMessages } from '#/shared/hooks/use-save-messages';
import { type ApiError, isSessionEnded } from '#/shared/lib/api-client';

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
  const saveMessages = useSaveMessages();
  const errorMessage = useErrorMessage();
  const translate = useTranslations('saveMessages');
  const [message, setMessage] = useState<SaveMessage | null>(null);

  function showRefusal(error: ApiError) {
    if (isSessionEnded(error)) {
      setMessage(saveMessages.sessionEnded);
      return;
    }
    const fields = fieldErrors(error.fields);
    fields.forEach(({ field, reason }, index) =>
      form.setError(field, { message: reason }, { shouldFocus: index === 0 })
    );
    setMessage(
      fields.length
        ? saveMessages.checkFields
        : {
            text: translate('refused', { reason: errorMessage(error) }),
            isError: true,
          }
    );
  }

  return {
    message,
    setMessage,
    showRefusal,
    onChange: () => setMessage(null),
    onInvalid: () => setMessage(saveMessages.checkFields),
  };
}
