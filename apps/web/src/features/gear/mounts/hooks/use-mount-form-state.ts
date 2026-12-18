import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { ERROR_CODES } from '@roll-bound/contracts';

import {
  fieldErrorsOf,
  type MountFormValues,
  mountFormSchema,
} from '#/features/gear/mounts/schema/mount-form.schema';

import { useErrorMessage } from '#/shared/hooks/use-error-message';
import type { ApiError } from '#/shared/lib/api-client';

export type SaveMessage = { text: string; isError: boolean };

/** The pieces both screens share: the form, the header message, and the api's refusals. */
export function useMountFormState(defaultValues: MountFormValues) {
  const translate = useTranslations('mounts');
  const errorMessage = useErrorMessage();
  const invalidMessage = translate('notSavedInvalid');
  const [message, setMessage] = useState<SaveMessage | null>(null);
  const form = useForm({
    resolver: zodResolver(mountFormSchema),
    defaultValues,
  });

  /** Shows the api's refusal: its field errors inline, or its reason. */
  function showRefusal(error: ApiError) {
    const fields = fieldErrorsOf(error.fields);
    fields.forEach((field, index) =>
      form.setError(
        field,
        {
          message:
            error.code === ERROR_CODES.MOUNT_NAME_IN_USE
              ? translate('nameInUse')
              : translate(
                  field === 'name' ? 'nameRefused' : 'descriptionRefused'
                ),
        },
        { shouldFocus: index === 0 }
      )
    );
    setMessage({
      text:
        fields.length > 0
          ? invalidMessage
          : translate('notSaved', { reason: errorMessage(error) }),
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
    onInvalid: () => setMessage({ text: invalidMessage, isError: true }),
  };
}
