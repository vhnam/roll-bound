import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';

import { gearTitle } from '@/features/gear/common';
import { LENSES_PATH } from '@/features/gear/lenses/constants/lenses.constants';
import { mountsQuery } from '@/features/gear/lenses/mounts';
import {
  type Lens,
  lensQuery,
  useCreateLensMutation,
} from '@/features/gear/lenses/queries';
import {
  EMPTY_LENS_FORM,
  formFieldOf,
  lensFormSchema,
  toCreateLensBody,
} from '@/features/gear/lenses/schema/lens-form.schema';
import { ApiError } from '@/shared/lib/api-client';
import { ERROR_CODES } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

export type SaveMessage = { text: string; isError: boolean };

export type LensForm = ReturnType<typeof useAddLensForm>['form'];

const INVALID_MESSAGE = 'Not saved. Check the marked fields.';

/** The Add lens screen (spec: Add a lens, AC22, AC24). */
export function useAddLensForm() {
  const router = useRouter();
  // Busy until the list renders, not only until the api answers.
  const [navigating, startTransition] = useTransition();
  // Made once for this draft. A retry after a lost response sends the same ID, so
  // the api applies at most one of the attempts.
  const [draftId, setDraftId] = useState(() => crypto.randomUUID());
  const [message, setMessage] = useState<SaveMessage | null>(null);
  const [isUnconfirmed, setIsUnconfirmed] = useState(false);
  const { mutateAsync: create } = useCreateLensMutation();
  const queryClient = useQueryClient();
  const mounts = useQuery({
    ...mountsQuery,
    select: (list) =>
      list
        .filter((mount) => mount.status === 'active')
        .sort((left, right) => left.position - right.position),
  });

  const form = useForm({
    resolver: zodResolver(lensFormSchema),
    defaultValues: EMPTY_LENS_FORM,
  });
  const { isDirty, isSubmitting } = form.formState;

  // Shown in the list's toast, because Edit lens doesn't exist yet.
  // shortcut: goes back to the list; open the Edit screen once it exists (spec: after a successful add).
  function added(lens: Lens) {
    toast.add({
      title: `${gearTitle(lens)} was added to your lenses.`,
      type: 'success',
    });
    startTransition(() => router.replace(LENSES_PATH));
  }

  function notConfirmed(title: string) {
    setIsUnconfirmed(true);
    setMessage({
      text: `Couldn't confirm whether ${title} was saved. It may still be saved. Press Save to try again.`,
      isError: true,
    });
  }

  // After a lost response or ID_IN_USE. The ID was made for this draft, so an
  // existing item means the add succeeded; a 404 proves nothing, because the add
  // can still commit.
  async function confirmAdd(title: string) {
    try {
      added(await queryClient.fetchQuery(lensQuery(draftId)));
    } catch {
      notConfirmed(title);
    }
  }

  function refused(error: ApiError, title: string) {
    if (error.code === ERROR_CODES.ITEM_DELETED) {
      // Adding it again is the photographer's choice, with a new ID.
      setDraftId(crypto.randomUUID());
      setIsUnconfirmed(false);
      setMessage({
        text: `${title} was saved and then deleted on another device. Press Save to add it again.`,
        isError: true,
      });
      return;
    }
    const fields = Object.entries(error.fields ?? {}).flatMap(
      ([contractField, reason]) => {
        const field = formFieldOf(contractField);
        return field ? [{ field, reason }] : [];
      }
    );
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
      const body = toCreateLensBody(draftId, values);
      const title = gearTitle({ ...body, nickname: body.nickname ?? null });
      try {
        added(await create(body));
      } catch (error) {
        if (error instanceof ApiError && error.code !== ERROR_CODES.ID_IN_USE) {
          refused(error, title);
        } else {
          await confirmAdd(title);
        }
      }
    },
    () => setMessage({ text: INVALID_MESSAGE, isError: true })
  );

  // A message describes the last save: the next change replaces it.
  const onChange = () => setMessage(null);

  // While an add is unconfirmed the form is never clean (spec: AC24).
  const hasUnsavedChanges = isDirty || isUnconfirmed;
  const status: SaveMessage | null =
    message ??
    (hasUnsavedChanges ? { text: 'Unsaved changes', isError: false } : null);

  return {
    form,
    mounts,
    status,
    hasUnsavedChanges,
    isSaving: isSubmitting || navigating,
    onSubmit,
    onChange,
  };
}
