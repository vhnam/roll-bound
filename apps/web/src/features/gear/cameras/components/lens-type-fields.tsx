import type { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';

import { Badge } from '@roll-bound/ui/components/badge';
import { FieldDescription } from '@roll-bound/ui/components/field';

import {
  LENS_TYPE_LABELS,
  OTHER_MOUNT,
} from '#/features/gear/cameras/constants/cameras.constants';
import type { CameraForm } from '#/features/gear/cameras/hooks/use-camera-form-save';
import {
  lensLabel,
  mountFormatError,
  mountsForFormat,
} from '#/features/gear/cameras/lib/camera-inventory';
import type { Camera } from '#/features/gear/cameras/queries';
import {
  ApertureMarkingsSection,
  formatFocalLength,
  formatMaxAperture,
  parseFocalLength,
  parseMaxAperture,
  readOpticsFromName,
} from '#/features/gear/common';
import { type Mount } from '#/features/gear/mounts';
import { InputField } from '#/shared/components/form/input-field';
import { RadioCardField } from '#/shared/components/form/radio-card-field';
import { SelectField } from '#/shared/components/form/select-field';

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
        <BuiltInLensFields
          form={form}
          // A lens already saved on the camera keeps its specifications (AC8).
          fillsFromName={!savedCamera?.builtInLens}
          onEdit={onEdit}
        />
      )}
    </>
  );
}

type MountFieldProps = Omit<LensTypeFieldsProps, 'savedCamera'>;

function MountField({ form, mounts, onEdit }: MountFieldProps) {
  const {
    control,
    watch,
    formState: { errors },
  } = form;
  const [format, mountId] = watch(['format', 'mountId']);
  const offered = mountsForFormat(mounts.data ?? [], format);
  const current = mounts.data?.find((mount) => mount.id === mountId);
  // The chosen mount stays listed when it doesn't fit, so the select still shows it.
  const listed =
    current && !offered.includes(current) ? [current, ...offered] : offered;
  const options = [
    ...listed.map((mount) => ({
      value: mount.id,
      label: mount.name,
      content: (
        <>
          <span className="font-mono">{mount.name}</span>
          {mount.description && (
            <span className="ml-auto pl-4 text-muted-foreground">
              {mount.description}
            </span>
          )}
        </>
      ),
    })),
    {
      value: OTHER_MOUNT,
      label: 'Other',
      content: (
        <>
          Other
          <span className="ml-auto pl-4 text-muted-foreground">
            Mount not listed
          </span>
        </>
      ),
    },
  ];
  const error =
    errors.mountId?.message ??
    mountFormatError(mounts.data, mountId, format) ??
    undefined;

  return (
    <div className="border border-primary/30 bg-primary/5 p-4">
      <SelectField
        control={control}
        name="mountId"
        label="Mount"
        options={options}
        placeholder={
          !format
            ? 'Choose a film format first'
            : mounts.isPending
              ? 'Loading mounts…'
              : 'e.g. M, LTM, Nikon F…'
        }
        disabled={!mounts.data || !format}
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
            'If yours is missing, choose Other.'
          )
        }
      />
    </div>
  );
}

type FilledField = 'focalLength' | 'maxAperture';

type BuiltInLensFieldsProps = {
  form: CameraForm;
  fillsFromName: boolean;
  onEdit: () => void;
};

function BuiltInLensFields({
  form,
  fillsFromName,
  onEdit,
}: BuiltInLensFieldsProps) {
  const {
    control,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = form;
  const [focalLength, maxAperture] = watch(['focalLength', 'maxAperture']);
  // The values that came from the name; a field the photographer edited is never filled.
  const [filled, setFilled] = useState<Partial<Record<FilledField, string>>>(
    {}
  );
  const [edited, setEdited] = useState<ReadonlySet<FilledField>>(new Set());

  // Read when the name field is left, or before a save from it (spec: AC8).
  function fillFromName() {
    if (!fillsFromName) return;
    const read = readOpticsFromName(getValues('builtInLensName'));
    const next: Partial<Record<FilledField, string>> = {};
    for (const field of ['focalLength', 'maxAperture'] as const) {
      if (edited.has(field)) continue;
      setValue(field, read[field] ?? '', {
        shouldDirty: true,
        shouldValidate: form.formState.isSubmitted,
      });
      if (read[field]) next[field] = read[field];
    }
    setFilled(next);
  }

  const markEdited = (field: FilledField) => () => {
    setEdited((current) => new Set(current).add(field));
    setFilled((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const focal = parseFocalLength(focalLength);
  const aperture = parseMaxAperture(maxAperture);
  const readings: Record<FilledField, string | null> = {
    focalLength:
      focal &&
      `${focal.focalMinMm === focal.focalMaxMm ? 'Prime' : 'Zoom'}, ${formatFocalLength(focal)}`,
    maxAperture: aperture && formatMaxAperture(aperture),
  };

  const opticsField = (
    field: FilledField,
    label: string,
    placeholder: string,
    hint: string
  ) => (
    <InputField
      control={control}
      name={field}
      label={label}
      labelAside={
        filled[field] !== undefined && (
          <Badge id={`${field}-filled`} variant="secondary" aria-live="polite">
            Filled from the name
          </Badge>
        )
      }
      placeholder={placeholder}
      className="bg-background font-mono"
      aria-required
      aria-describedby={
        filled[field] !== undefined ? `${field}-filled` : undefined
      }
      onChange={markEdited(field)}
      description={hint}
    >
      {!errors[field] && readings[field] && (
        <FieldDescription>{readings[field]}</FieldDescription>
      )}
    </InputField>
  );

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
        onBlur={fillFromName}
        onKeyDown={(event) => {
          // Enter saves: read the name first, as leaving the field would.
          if (event.key === 'Enter') fillFromName();
        }}
        description={
          fillsFromName &&
          'Leaving this field fills the focal length and maximum aperture.'
        }
      />

      <div className="grid grid-cols-2 gap-4">
        {opticsField(
          'focalLength',
          'Focal length (mm)',
          '40 or 35-70',
          'Prime: 40. Zoom: 35-70.'
        )}
        {opticsField(
          'maxAperture',
          'Maximum aperture',
          '1.7 or 3.5-4.5',
          'One value: 2.8. Variable: 3.5-4.5.'
        )}
      </div>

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
