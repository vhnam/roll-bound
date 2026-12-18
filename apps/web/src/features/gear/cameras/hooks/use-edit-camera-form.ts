import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import { toast } from '@roll-bound/ui/components/toast';

import { cameraDetailsPath } from '#/features/gear/cameras/constants/cameras.constants';
import {
  type SaveMessage,
  useCameraFormSave,
} from '#/features/gear/cameras/hooks/use-camera-form-save';
import { useCameraLabels } from '#/features/gear/cameras/hooks/use-camera-labels';
import {
  formatSpeed,
  type SpeedStepsValue,
} from '#/features/gear/cameras/lib/shutter-speeds';
import { type Camera, useCameraWrites } from '#/features/gear/cameras/queries';
import {
  type CameraFormValues,
  toCameraFormValues,
  toCreateCameraBody,
} from '#/features/gear/cameras/schema/camera-form.schema';
import {
  useDescribeValue,
  useGearEditSave,
  useGearText,
} from '#/features/gear/common';

import { useFilmFormatLabels } from '#/shared/hooks/use-film-format-labels';

// The fields that count as one when changes from two devices are merged.
const GROUPS = [
  ['purchaseAmount', 'purchaseCurrency'],
  ['slowestSpeed', 'fastestSpeed', 'speedSteps', 'shutterSpeeds'],
  ['smallestAperture', 'stopSpacing', 'apertures'],
];
// With a change of lens type, the type and everything under it is one field.
const LENS_TYPE_GROUP = [
  'lensType',
  'mountId',
  'builtInLensName',
  'focalLength',
  'maxAperture',
  'smallestAperture',
  'stopSpacing',
  'apertures',
  'lensSerialNumber',
];

/** The Edit camera screen: the Add camera form, filled in, saved against the loaded version. */
export function useEditCameraForm(camera: Camera) {
  const router = useRouter();
  const translate = useTranslations('cameras.form');
  const cameraLabels = useCameraLabels();
  const formats = useFilmFormatLabels();
  const describeValue = useDescribeValue();
  const { savedMessage } = useGearText();
  // Busy until the camera page renders, not only until the api answers.
  const [navigating, startTransition] = useTransition();
  const writes = useCameraWrites();

  const { form, mounts, message, setMessage, showRefusal, onSubmit, onChange } =
    useCameraFormSave(toCameraFormValues(camera), save);

  // A declaration, called only on submit: it reads `edit` after it exists.
  async function save(values: CameraFormValues) {
    await edit.save(values);
  }

  const edit = useGearEditSave({
    item: camera,
    noun: 'camera',
    form,
    toValues: toCameraFormValues,
    toItem: (base, values) => {
      // The star isn't on this form: it keeps its saved value.
      const {
        id: _id,
        favorite: _favorite,
        ...changes
      } = toCreateCameraBody(base.id, values);
      return { ...base, ...changes } as Camera;
    },
    update: writes.update,
    fetchLatest: writes.fetchLatest,
    groupsOf: (sides) =>
      new Set(sides.map((side) => side.lensType)).size > 1
        ? [LENS_TYPE_GROUP, ...GROUPS]
        : GROUPS,
    describe: (field, value) => {
      const labels: Record<string, (value: string) => string> = {
        format: (format) => formats[format as Camera['format']],
        lensType: (type) => cameraLabels.lensType[type as Camera['lensType']],
        speedSteps: (steps) =>
          cameraLabels.speedSteps[steps as SpeedStepsValue],
        slowestSpeed: formatSpeed,
        fastestSpeed: formatSpeed,
      };
      if (field === 'shutterSpeeds' && (value as string[]).length > 0) {
        return (value as string[]).map(formatSpeed).join(', ');
      }
      const label = labels[field];
      return label && value
        ? label(value as string)
        : describeValue(field, value, mounts.data);
    },
    onSaved: (saved, before) => {
      toast.add({
        title: savedMessage(saved, before),
        type: 'success',
      });
      startTransition(() => router.replace(cameraDetailsPath(saved.id)));
    },
    onRefused: showRefusal,
    setMessage,
  });

  const { isDirty, isSubmitting } = form.formState;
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
    savedCamera: edit.base as Camera | null,
    edit,
  };
}
