import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';

import { toast } from '@roll-bound/ui/components/toast';

import {
  reasonKey,
  useDescribeValue,
  useGearText,
  useSaveMessages,
  useGearEditSave,
} from '#/features/gear/common';
import { lensDetailsPath } from '#/features/gear/lenses/constants/lenses.constants';
import type { SaveMessage } from '#/features/gear/lenses/hooks/use-add-lens-form';
import { type Lens, useLensWrites } from '#/features/gear/lenses/queries';
import {
  fieldErrorsOf,
  lensFormSchema,
  toCreateLensBody,
  toLensFormValues,
} from '#/features/gear/lenses/schema/lens-form.schema';
import { useMounts } from '#/features/gear/mounts';

import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { useFieldMessage } from '#/shared/hooks/use-field-message';
import { type ApiError, isSessionEnded } from '#/shared/lib/api-client';

// The fields that count as one when changes from two devices are merged.
const GROUPS = [
  ['purchaseAmount', 'purchaseCurrency'],
  ['smallestAperture', 'stopSpacing', 'apertures'],
];

/** The Edit lens screen: the Add lens form, filled in, saved against the loaded version. */
export function useEditLensForm(lens: Lens) {
  const router = useRouter();
  const translate = useTranslations('lenses.form');
  const saveMessages = useSaveMessages();
  const errorMessage = useErrorMessage();
  const fieldMessage = useFieldMessage();
  const describeValue = useDescribeValue();
  const { savedMessage } = useGearText();
  // Busy until the lens page renders, not only until the api answers.
  const [navigating, startTransition] = useTransition();
  const [message, setMessage] = useState<SaveMessage | null>(null);
  const writes = useLensWrites();
  const mounts = useMounts();

  const form = useForm({
    resolver: zodResolver(lensFormSchema),
    // Checked on leaving a field, then as it's typed.
    mode: 'onTouched',
    defaultValues: toLensFormValues(lens),
  });
  const { isDirty, isSubmitting } = form.formState;

  function refused(error: ApiError) {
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

  const edit = useGearEditSave({
    item: lens,
    noun: 'lens',
    form,
    toValues: toLensFormValues,
    toItem: (base, values) => {
      // The star isn't on this form: it keeps its saved value.
      const {
        id: _id,
        favorite: _favorite,
        ...changes
      } = toCreateLensBody(base.id, values);
      return { ...base, ...changes };
    },
    update: writes.update,
    fetchLatest: writes.fetchLatest,
    groupsOf: () => GROUPS,
    describe: (field, value) => describeValue(field, value, mounts.data),
    onSaved: (saved, before) => {
      toast.add({ title: savedMessage(saved, before), type: 'success' });
      startTransition(() => router.replace(lensDetailsPath(saved.id)));
    },
    onRefused: refused,
    setMessage,
  });

  const onSubmit = form.handleSubmit(
    async (values) => {
      setMessage(null);
      await edit.save(values);
    },
    () => setMessage(saveMessages.checkFields)
  );

  // A message describes the last save: the next change replaces it.
  const onChange = () => setMessage(null);

  // While a save is unconfirmed the form is never clean (spec: AC24).
  const hasUnsavedChanges = !edit.isDeleted && (isDirty || edit.isUnconfirmed);
  const status: SaveMessage | null =
    message ??
    (hasUnsavedChanges ? { text: translate('unsaved'), isError: false } : null);

  return {
    form,
    mounts,
    status,
    hasUnsavedChanges,
    isUnconfirmed: edit.isUnconfirmed,
    isSaveBlocked: edit.isBlocked,
    isSending: edit.isSending,
    isSaving: isSubmitting || navigating,
    onSubmit,
    onChange,
    saved: edit.base,
    edit,
  };
}
