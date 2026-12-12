import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';

import { ERROR_CODES } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

import {
  type FormValues,
  gearTitle,
  handAddOver,
  isSameForm,
  SESSION_ENDED_MESSAGE,
  type SaveMessage,
  unconfirmedMessage,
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
  toCreateLensBody,
  toLensFormValues,
} from '#/features/gear/lenses/schema/lens-form.schema';
import { useMounts } from '#/features/gear/mounts';

import { useSending } from '#/shared/hooks/use-sending';
import { ApiError, isSessionEnded } from '#/shared/lib/api-client';
import { rememberReturn } from '#/shared/lib/list/list-return';

type Attempt = { raw: FormValues; saved: FormValues };

export type { SaveMessage };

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
  // What was sent without an answer: any of them may be what was saved.
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const { isSending, send } = useSending();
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

  // Opens the new lens (spec: after a successful add).
  function added(lens: Lens) {
    toast.add({
      title: `${gearTitle(lens)} was added to your lenses.`,
      type: 'success',
    });
    rememberReturn({
      path: LENSES_PATH,
      itemId: lens.id,
      scrollY: 0,
      isNew: true,
    });
    startTransition(() => router.replace(lensDetailsPath(lens.id)));
  }

  function notConfirmed(title: string, error: unknown) {
    setIsUnconfirmed(true);
    setMessage(
      unconfirmedMessage(title, 'Press Add lens to try again.', error)
    );
  }

  async function finish(lens: Lens, title: string, attempt: Attempt) {
    if (isSameForm({ ...form.getValues() }, attempt.raw)) added(lens);
    else await confirmAdd(title, [attempt]);
  }

  // After a lost response or ID_IN_USE. The ID was made for this draft, so an
  // existing item means the add succeeded; a 404 proves nothing, because the add
  // can still commit.
  async function confirmAdd(title: string, sentValues: Attempt[]) {
    let latest: Lens;
    try {
      latest = await queryClient.fetchQuery(lensQuery(draftId));
    } catch (error) {
      setAttempts(sentValues);
      notConfirmed(title, error);
      return;
    }
    const found = toLensFormValues(latest);
    const match = sentValues.find((sent) => isSameForm(found, sent.saved));
    const sent = match ?? sentValues.at(-1)!;
    const draft = { ...form.getValues() };
    if (match && isSameForm(draft, match.raw)) {
      added(latest);
      return;
    }
    // Changed elsewhere, or typed since: the Edit screen shows both (spec: AC24).
    handAddOver(latest.id, {
      sent: sent.raw,
      draft,
      isChangedElsewhere: !match,
    });
    toast.add({
      title: `${gearTitle(latest)} was added to your lenses.`,
      type: 'success',
    });
    startTransition(() => router.replace(lensEditPath(latest.id)));
  }

  function refused(error: ApiError, title: string) {
    if (error.code === ERROR_CODES.ITEM_DELETED) {
      // Adding it again is the photographer's choice, with a new ID.
      setDraftId(crypto.randomUUID());
      setIsUnconfirmed(false);
      setAttempts([]);
      setMessage({
        text: `${title} was saved and then deleted on another device. Press Add lens to add it again.`,
        isError: true,
      });
      return;
    }
    if (isSessionEnded(error)) {
      setMessage(SESSION_ENDED_MESSAGE);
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
      const body = toCreateLensBody(draftId, values);
      const title = gearTitle({ ...body, nickname: body.nickname ?? null });
      const attempt = {
        raw: values,
        saved: toLensFormValues(body as Lens),
      };
      try {
        const created = await send(() => create(body));
        // Typed while it was sent: kept, on the Edit screen.
        await finish(created, title, attempt);
      } catch (error) {
        if (error instanceof ApiError && error.code !== ERROR_CODES.ID_IN_USE) {
          refused(error, title);
          // A refused retry settles only itself: an earlier add can still apply.
          // ITEM_DELETED settles them all.
          if (error.code !== ERROR_CODES.ITEM_DELETED && attempts.length > 0) {
            await send(() => confirmAdd(title, attempts));
          }
        } else {
          await send(() => confirmAdd(title, [...attempts, attempt]));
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
    isSending,
    isSaving: isSubmitting || navigating,
    onSubmit,
    onChange,
  };
}
