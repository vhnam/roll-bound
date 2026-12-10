import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';

import { gearTitle } from '@/features/gear/common';
import { lensDetailsPath } from '@/features/gear/lenses/constants/lenses.constants';
import type { SaveMessage } from '@/features/gear/lenses/hooks/use-add-lens-form';
import { useLensMounts } from '@/features/gear/lenses/hooks/use-lens-mounts';
import {
  type Lens,
  useUpdateLensMutation,
} from '@/features/gear/lenses/queries';
import {
  fieldErrorsOf,
  lensFormSchema,
  toCreateLensBody,
  toLensFormValues,
} from '@/features/gear/lenses/schema/lens-form.schema';
import { ApiError, isNotFound } from '@/shared/lib/api-client';
import { ERROR_CODES } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

const INVALID_MESSAGE = 'Not saved. Check the marked fields.';

/** The Edit lens screen: the Add lens form, filled in, saved against the loaded version. */
export function useEditLensForm(lens: Lens) {
  const router = useRouter();
  // Busy until the lens page renders, not only until the api answers.
  const [navigating, startTransition] = useTransition();
  const [message, setMessage] = useState<SaveMessage | null>(null);
  const { mutateAsync: update } = useUpdateLensMutation();
  const mounts = useLensMounts(lens.mountId);
  const title = gearTitle(lens);

  const form = useForm({
    resolver: zodResolver(lensFormSchema),
    defaultValues: toLensFormValues(lens),
  });
  const { isDirty, isSubmitting } = form.formState;

  function refused(error: ApiError) {
    if (error.code === ERROR_CODES.STALE_VERSION) {
      setMessage({
        text: `Not saved. ${title} was changed on another device. Reload the page to see the changes.`,
        isError: true,
      });
      return;
    }
    const fields = fieldErrorsOf(error.fields);
    fields.forEach(({ field, reason }, index) =>
      form.setError(field, { message: reason }, { shouldFocus: index === 0 })
    );
    setMessage({
      text: fields.length > 0 ? INVALID_MESSAGE : `Not saved. ${error.message}`,
      isError: true,
    });
  }

  const onSubmit = form.handleSubmit(
    async (values) => {
      setMessage(null);
      // The star isn't on this form: it keeps its saved value.
      const {
        id: _id,
        favorite: _favorite,
        ...changes
      } = toCreateLensBody(lens.id, values);
      try {
        const saved = await update({ ...lens, ...changes });
        // Clean, so leaving doesn't ask.
        form.reset(values);
        toast.add({ title: `${gearTitle(saved)} was saved.`, type: 'success' });
        startTransition(() => router.replace(lensDetailsPath(lens.id)));
      } catch (error) {
        if (isNotFound(error)) {
          setMessage({
            text: `Not saved. ${title} was deleted on another device.`,
            isError: true,
          });
        } else if (error instanceof ApiError) {
          refused(error);
        } else {
          // Saving again is safe: if the first save went through, the version check refuses the second.
          setMessage({
            text: `Couldn't confirm whether ${title} was saved. Check your connection, then press Save again.`,
            isError: true,
          });
        }
      }
    },
    () => setMessage({ text: INVALID_MESSAGE, isError: true })
  );

  // A message describes the last save: the next change replaces it.
  const onChange = () => setMessage(null);

  const status: SaveMessage | null =
    message ?? (isDirty ? { text: 'Unsaved changes', isError: false } : null);

  return {
    form,
    mounts,
    status,
    hasUnsavedChanges: isDirty,
    isSaving: isSubmitting || navigating,
    onSubmit,
    onChange,
  };
}
