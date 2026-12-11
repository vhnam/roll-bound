import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import { ERROR_CODES } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

import { cameraDetailsPath } from '#/features/gear/cameras/constants/cameras.constants';
import {
  type SaveMessage,
  useCameraFormSave,
} from '#/features/gear/cameras/hooks/use-camera-form-save';
import {
  type Camera,
  useUpdateCameraMutation,
} from '#/features/gear/cameras/queries';
import {
  type CameraFormValues,
  toCameraFormValues,
  toCreateCameraBody,
} from '#/features/gear/cameras/schema/camera-form.schema';
import { gearTitle } from '#/features/gear/common';
import { ApiError, isNotFound } from '#/shared/lib/api-client';

/** The Edit camera screen: the Add camera form, filled in, saved against the loaded version. */
export function useEditCameraForm(camera: Camera) {
  const router = useRouter();
  // Busy until the camera page renders, not only until the api answers.
  const [navigating, startTransition] = useTransition();
  const { mutateAsync: update } = useUpdateCameraMutation();
  const title = gearTitle(camera);

  const { form, mounts, message, setMessage, showRefusal, onSubmit, onChange } =
    useCameraFormSave(toCameraFormValues(camera), camera.mountId, save);

  // A declaration, called only on submit: it reads the form after it exists.
  async function save(values: CameraFormValues) {
    // The star isn't on this form: it keeps its saved value.
    const {
      id: _id,
      favorite: _favorite,
      ...changes
    } = toCreateCameraBody(camera.id, values);
    try {
      const saved = await update({ ...camera, ...changes } as Camera);
      // Clean, so leaving doesn't ask.
      form.reset(values);
      toast.add({
        title: `${gearTitle(saved)} was saved.`,
        type: 'success',
      });
      startTransition(() => router.replace(cameraDetailsPath(camera.id)));
    } catch (error) {
      if (isNotFound(error)) {
        setMessage({
          text: `Not saved. ${title} was deleted on another device.`,
          isError: true,
        });
      } else if (
        error instanceof ApiError &&
        error.code === ERROR_CODES.STALE_VERSION
      ) {
        setMessage({
          text: `Not saved. ${title} was changed on another device. Reload the page to see the changes.`,
          isError: true,
        });
      } else if (error instanceof ApiError) {
        showRefusal(error);
      } else {
        // Saving again is safe: if the first save went through, the version check refuses the second.
        setMessage({
          text: `Couldn't confirm whether ${title} was saved. Check your connection, then press Save changes again.`,
          isError: true,
        });
      }
    }
  }

  const { isDirty, isSubmitting } = form.formState;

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
    savedCamera: camera as Camera | null,
  };
}
