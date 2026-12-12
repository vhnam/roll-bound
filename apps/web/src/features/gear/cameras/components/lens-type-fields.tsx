import type { UseQueryResult } from '@tanstack/react-query';

import {
  LENS_TYPE_LABELS,
  UNKNOWN_MOUNT,
} from '#/features/gear/cameras/constants/cameras.constants';
import type { CameraForm } from '#/features/gear/cameras/hooks/use-camera-form-save';
import { lensLabel } from '#/features/gear/cameras/lib/camera-inventory';
import type { Camera } from '#/features/gear/cameras/queries';
import { ApertureMarkingsSection, OpticsInputs } from '#/features/gear/common';
import { type Mount, mountOptions } from '#/features/gear/mounts';

import { InputField } from '#/shared/components/form/input-field';
import { RadioCardField } from '#/shared/components/form/radio-card-field';
import { SearchSelectField } from '#/shared/components/form/search-select-field';

const LENS_TYPE_HINTS = {
  interchangeable: 'Records the body mount; lenses are chosen on rolls.',
  fixed: 'The lens is part of the camera and saved with it.',
} as const;

type LensTypeFieldsProps = {
  form: CameraForm;
  mounts: UseQueryResult<Mount[]>;
  /** The saved camera on an Edit screen, for the warning before a type change. */
  savedCamera: Camera | null;
  onEdit: () => void;
};

/** Lens type, then the mount or the built-in lens (spec: AC2, AC3, AC4). */
export function LensTypeFields({
  form,
  mounts,
  savedCamera,
  onEdit,
}: LensTypeFieldsProps) {
  const { control, watch } = form;
  const lensType = watch('lensType');

  // A saved camera loses the other type's details on save (AC4).
  const typeWarning =
    savedCamera && lensType && lensType !== savedCamera.lensType
      ? savedCamera.lensType === 'fixed'
        ? 'Saving will remove the built-in lens details.'
        : `Saving will remove the ${lensLabel(savedCamera)}.`
      : null;

  return (
    <>
      <RadioCardField
        control={control}
        name="lensType"
        label="Lens type"
        options={(['interchangeable', 'fixed'] as const).map((type) => ({
          value: type,
          label: LENS_TYPE_LABELS[type],
          hint: LENS_TYPE_HINTS[type],
        }))}
        notice={
          typeWarning && (
            <p className="text-xs text-destructive">{typeWarning}</p>
          )
        }
        onValueChange={onEdit}
      />

      {lensType === 'interchangeable' && (
        <MountField form={form} mounts={mounts} onEdit={onEdit} />
      )}
      {lensType === 'fixed' && (
        <BuiltInLensFields form={form} onEdit={onEdit} />
      )}
    </>
  );
}

type MountFieldProps = Omit<LensTypeFieldsProps, 'savedCamera'>;

function MountField({ form, mounts, onEdit }: MountFieldProps) {
  const {
    control,
    formState: { errors },
  } = form;
  const options = mountOptions(mounts.data ?? [], UNKNOWN_MOUNT);
  const error = errors.mountId?.message;

  return (
    <div className="border border-primary/30 bg-primary/5 p-4">
      <SearchSelectField
        control={control}
        name="mountId"
        label="Mount"
        options={options}
        noMatchText="No matching mount. Choose Unknown mount."
        placeholder={
          mounts.isPending
            ? 'Loading mounts…'
            : 'Search mounts, e.g. M, LTM, Nikon F…'
        }
        disabled={!mounts.data}
        required
        className="w-full bg-background"
        error={error}
        onValueChange={onEdit}
        descriptionClassName={mounts.isError ? 'text-destructive' : undefined}
        description={
          mounts.isError ? (
            <>
              Couldn't load the mounts.{' '}
              <button
                type="button"
                className="underline"
                onClick={() => void mounts.refetch()}
              >
                Retry
              </button>
            </>
          ) : (
            'Not listed? Choose Unknown mount. Your administrator can add it.'
          )
        }
      />
    </div>
  );
}

type BuiltInLensFieldsProps = {
  form: CameraForm;
  onEdit: () => void;
};

function BuiltInLensFields({ form, onEdit }: BuiltInLensFieldsProps) {
  const { control } = form;

  return (
    <div className="flex flex-col gap-4 border border-primary/30 bg-primary/5 p-4">
      <div className="border-b pb-3">
        <h3 className="font-heading text-sm font-medium">Built-in lens</h3>
        <p className="text-xs text-muted-foreground">
          Saved on the camera; it never appears among your lenses.
        </p>
      </div>

      <InputField
        control={control}
        name="builtInLensName"
        label="Built-in lens name"
        placeholder="e.g. Canon Lens 40mm f/1.7"
        className="bg-background"
        aria-required
      />

      <OpticsInputs form={form} inputClassName="bg-background" />

      <InputField
        control={control}
        name="lensSerialNumber"
        label="Lens serial number (optional)"
        placeholder="e.g. 209481"
        className="bg-background font-mono"
        description="Separate from the camera serial number."
      />

      <ApertureMarkingsSection form={form} onEdit={onEdit} />
    </div>
  );
}
