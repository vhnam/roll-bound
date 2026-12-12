import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { ERROR_CODES } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

import {
  cameraDetailsPath,
  cameraEditPath,
  CAMERAS_PATH,
} from '#/features/gear/cameras/constants/cameras.constants';
import {
  type SaveMessage,
  useCameraFormSave,
} from '#/features/gear/cameras/hooks/use-camera-form-save';
import {
  type Camera,
  cameraQuery,
  useCreateCameraMutation,
} from '#/features/gear/cameras/queries';
import {
  EMPTY_CAMERA_FORM,
  toCreateCameraBody,
  toCameraFormValues,
} from '#/features/gear/cameras/schema/camera-form.schema';
import {
  type FormValues,
  gearTitle,
  handAddOver,
  isSameForm,
} from '#/features/gear/common';

import { useSending } from '#/shared/hooks/use-sending';
import { ApiError } from '#/shared/lib/api-client';
import { rememberReturn } from '#/shared/lib/list/list-return';

type Attempt = { raw: FormValues; saved: FormValues };

/** The Add camera screen (spec: Cameras, AC22, AC24). */
export function useAddCameraForm() {
  const router = useRouter();
  // Busy until the camera page renders, not only until the api answers.
  const [navigating, startTransition] = useTransition();
  // Made once for this draft. A retry after a lost response sends the same ID, so
  // the api applies at most one of the attempts.
  const [draftId, setDraftId] = useState(() => crypto.randomUUID());
  const [isUnconfirmed, setIsUnconfirmed] = useState(false);
  // What was sent without an answer: any of them may be what was saved.
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const { isSending, send } = useSending();
  const { mutateAsync: create } = useCreateCameraMutation();
  const queryClient = useQueryClient();

  const { form, mounts, message, setMessage, showRefusal, onSubmit, onChange } =
    useCameraFormSave(EMPTY_CAMERA_FORM, async (values) => {
      const body = toCreateCameraBody(draftId, values);
      const title = gearTitle(body);
      const attempt = {
        raw: values,
        saved: toCameraFormValues(body as Camera),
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
    });
  const { isDirty, isSubmitting } = form.formState;

  // Opens the new camera (spec: after a successful add).
  function added(camera: Camera) {
    toast.add({
      title: `${gearTitle(camera)} was added to your cameras.`,
      type: 'success',
    });
    rememberReturn({
      path: CAMERAS_PATH,
      itemId: camera.id,
      scrollY: 0,
      isNew: true,
    });
    startTransition(() => router.replace(cameraDetailsPath(camera.id)));
  }

  async function finish(camera: Camera, title: string, attempt: Attempt) {
    if (isSameForm({ ...form.getValues() }, attempt.raw)) added(camera);
    else await confirmAdd(title, [attempt]);
  }

  // After a lost response or ID_IN_USE. The ID was made for this draft, so an
  // existing item means the add succeeded; a 404 proves nothing, because the add
  // can still commit.
  async function confirmAdd(title: string, sentValues: Attempt[]) {
    let latest: Camera;
    try {
      latest = await queryClient.fetchQuery(cameraQuery(draftId));
    } catch {
      setAttempts(sentValues);
      setIsUnconfirmed(true);
      setMessage({
        text: `Couldn't confirm whether ${title} was saved. It may still be saved. Press Add camera to try again.`,
        isError: true,
      });
      return;
    }
    const found = toCameraFormValues(latest);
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
      title: `${gearTitle(latest)} was added to your cameras.`,
      type: 'success',
    });
    startTransition(() => router.replace(cameraEditPath(latest.id)));
  }

  function refused(error: ApiError, title: string) {
    if (error.code === ERROR_CODES.ITEM_DELETED) {
      // Adding it again is the photographer's choice, with a new ID.
      setDraftId(crypto.randomUUID());
      setIsUnconfirmed(false);
      setAttempts([]);
      setMessage({
        text: `${title} was saved and then deleted on another device. Press Add camera to add it again.`,
        isError: true,
      });
      return;
    }
    showRefusal(error);
  }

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
    savedCamera: null as Camera | null,
  };
}
