import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { ERROR_CODES } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

import { cameraDetailsPath } from '#/features/gear/cameras/constants/cameras.constants';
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
} from '#/features/gear/cameras/schema/camera-form.schema';
import { gearTitle } from '#/features/gear/common';
import { ApiError } from '#/shared/lib/api-client';

/** The Add camera screen (spec: Cameras, AC22, AC24). */
export function useAddCameraForm() {
  const router = useRouter();
  // Busy until the camera page renders, not only until the api answers.
  const [navigating, startTransition] = useTransition();
  // Made once for this draft. A retry after a lost response sends the same ID, so
  // the api applies at most one of the attempts.
  const [draftId, setDraftId] = useState(() => crypto.randomUUID());
  const [isUnconfirmed, setIsUnconfirmed] = useState(false);
  const { mutateAsync: create } = useCreateCameraMutation();
  const queryClient = useQueryClient();

  const { form, mounts, message, setMessage, showRefusal, onSubmit, onChange } =
    useCameraFormSave(EMPTY_CAMERA_FORM, null, async (values) => {
      const body = toCreateCameraBody(draftId, values);
      const title = gearTitle(body);
      try {
        added(await create(body));
      } catch (error) {
        if (error instanceof ApiError && error.code !== ERROR_CODES.ID_IN_USE) {
          refused(error, title);
        } else {
          await confirmAdd(title);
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
    startTransition(() => router.replace(cameraDetailsPath(camera.id)));
  }

  // After a lost response or ID_IN_USE. The ID was made for this draft, so an
  // existing item means the add succeeded; a 404 proves nothing, because the add
  // can still commit.
  async function confirmAdd(title: string) {
    try {
      added(await queryClient.fetchQuery(cameraQuery(draftId)));
    } catch {
      setIsUnconfirmed(true);
      setMessage({
        text: `Couldn't confirm whether ${title} was saved. It may still be saved. Press Add camera to try again.`,
        isError: true,
      });
    }
  }

  function refused(error: ApiError, title: string) {
    if (error.code === ERROR_CODES.ITEM_DELETED) {
      // Adding it again is the photographer's choice, with a new ID.
      setDraftId(crypto.randomUUID());
      setIsUnconfirmed(false);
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
    isSaving: isSubmitting || navigating,
    onSubmit,
    onChange,
    savedCamera: null as Camera | null,
  };
}
