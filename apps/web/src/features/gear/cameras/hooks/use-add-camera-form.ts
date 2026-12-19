import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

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
  type CameraFormValues,
  EMPTY_CAMERA_FORM,
  toCreateCameraBody,
  toCameraFormValues,
} from '#/features/gear/cameras/schema/camera-form.schema';
import { GEAR_NOUNS, useGearAdd } from '#/features/gear/common';

import { returnUrl } from '#/shared/lib/form/return-draft';

/** The Add camera screen (spec: Cameras, AC22, AC24). */
export function useAddCameraForm(returnToRoll?: string) {
  const translate = useTranslations('cameras.form');
  const { mutateAsync: create } = useCreateCameraMutation();
  const queryClient = useQueryClient();

  const { form, mounts, message, setMessage, showRefusal, onSubmit, onChange } =
    useCameraFormSave(EMPTY_CAMERA_FORM, save);

  // A declaration, called only on submit: it reads `add` after it exists.
  async function save(values: CameraFormValues) {
    await add.addGear(values);
  }

  const add = useGearAdd<
    Camera,
    ReturnType<typeof toCreateCameraBody>,
    CameraFormValues
  >({
    noun: GEAR_NOUNS.camera,
    form,
    setMessage,
    showRefusal,
    toBody: toCreateCameraBody,
    valuesOfBody: (body) => toCameraFormValues(body as Camera),
    valuesOfItem: toCameraFormValues,
    create,
    readLatest: (id) => queryClient.fetchQuery(cameraQuery(id)),
    paths: {
      list: CAMERAS_PATH,
      // Opened from a roll: the new camera goes back to it.
      details: returnToRoll
        ? (id) => returnUrl(returnToRoll, { cameraId: id })
        : cameraDetailsPath,
      edit: cameraEditPath,
    },
  });
  const { isDirty, isSubmitting } = form.formState;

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
    savedCamera: null as Camera | null,
  };
}
