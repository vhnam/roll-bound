import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import {
  GEAR_NOUNS,
  reasonKey,
  type SaveMessage,
  useGearAdd,
  useSaveMessages,
} from '#/features/gear/common';
import {
  lensDetailsPath,
  lensEditPath,
  LENSES_PATH,
} from '#/features/gear/lenses/constants/lenses.constants';
import {
  type Lens,
  lensQuery,
  useCreateLensMutation,
} from '#/features/gear/lenses/queries';
import {
  EMPTY_LENS_FORM,
  fieldErrorsOf,
  lensFormSchema,
  type LensFormValues,
  toCreateLensBody,
  toLensFormValues,
} from '#/features/gear/lenses/schema/lens-form.schema';
import { useMounts } from '#/features/gear/mounts';

import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { useFieldMessage } from '#/shared/hooks/use-field-message';
import { type ApiError, isSessionEnded } from '#/shared/lib/api-client';

export type { SaveMessage };

export type LensForm = ReturnType<typeof useAddLensForm>['form'];

/** The Add lens screen (spec: Add a lens, AC22, AC24). */
export function useAddLensForm() {
  const [message, setMessage] = useState<SaveMessage | null>(null);
  const translate = useTranslations('lenses.form');
  const saveMessages = useSaveMessages();
  const errorMessage = useErrorMessage();
  const fieldMessage = useFieldMessage();
  const { mutateAsync: create } = useCreateLensMutation();
  const queryClient = useQueryClient();
  const mounts = useMounts();

  const form = useForm({
    resolver: zodResolver(lensFormSchema),
    // Checked on leaving a field, then as it's typed.
    mode: 'onTouched',
    defaultValues: EMPTY_LENS_FORM,
  });
  const { isDirty, isSubmitting } = form.formState;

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

  const add = useGearAdd<
    Lens,
    ReturnType<typeof toCreateLensBody>,
    LensFormValues
  >({
    noun: GEAR_NOUNS.lens,
    form,
    setMessage,
    showRefusal,
    toBody: toCreateLensBody,
    valuesOfBody: (body) => toLensFormValues(body as Lens),
    valuesOfItem: toLensFormValues,
    create,
    readLatest: (id) => queryClient.fetchQuery(lensQuery(id)),
    paths: {
      list: LENSES_PATH,
      details: lensDetailsPath,
      edit: lensEditPath,
    },
  });

  const onSubmit = form.handleSubmit(
    async (values) => {
      setMessage(null);
      await add.addGear(values);
    },
    () => setMessage(saveMessages.checkFields)
  );

  // A message describes the last save: the next change replaces it.
  const onChange = () => setMessage(null);

  // While an add is unconfirmed the form is never clean (spec: AC24).
  const hasUnsavedChanges = isDirty || add.isUnconfirmed;
  const status: SaveMessage | null =
    message ??
    (hasUnsavedChanges ? { text: translate('unsaved'), isError: false } : null);

  return {
    form,
    mounts,
    status,
    hasUnsavedChanges,
    isSending: add.isSending,
    isSaving: isSubmitting || add.isNavigating,
    onSubmit,
    onChange,
  };
}
