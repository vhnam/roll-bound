import type { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';
import { Controller } from 'react-hook-form';

import { Badge } from '@roll-bound/ui/components/badge';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@roll-bound/ui/components/field';
import { Input } from '@roll-bound/ui/components/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@roll-bound/ui/components/select';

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
  const {
    register,
    watch,
    formState: { errors },
  } = form;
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
      <fieldset
        className="flex flex-col gap-2"
        aria-invalid={!!errors.lensType}
        aria-describedby="lensTypeMessage"
      >
        <legend className="mb-2 text-xs font-medium">Lens type</legend>
        <div className="grid grid-cols-2 gap-4">
          {(['interchangeable', 'fixed'] as const).map((type) => (
            <label
              key={type}
              className="flex cursor-pointer items-start gap-3 border p-3 transition-colors has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-2 has-focus-visible:ring-ring"
            >
              <input
                type="radio"
                value={type}
                // Named by the title alone; the hint describes it.
                aria-labelledby={`lensType-${type}`}
                aria-describedby={`lensType-${type}-hint`}
                className="mt-0.5 size-4 accent-primary"
                {...register('lensType', { onChange: onEdit })}
              />
              <span className="flex flex-col gap-0.5">
                <span id={`lensType-${type}`} className="text-xs font-medium">
                  {LENS_TYPE_LABELS[type]}
                </span>
                <span
                  id={`lensType-${type}-hint`}
                  className="text-xs text-muted-foreground"
                >
                  {LENS_TYPE_HINTS[type]}
                </span>
              </span>
            </label>
          ))}
        </div>
        <div id="lensTypeMessage" aria-live="polite">
          {typeWarning && (
            <p className="text-xs text-destructive">{typeWarning}</p>
          )}
          <FieldError errors={[errors.lensType]} />
        </div>
      </fieldset>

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
  const items: Record<string, string> = {
    ...Object.fromEntries(listed.map((mount) => [mount.id, mount.name])),
    ...(format && { [OTHER_MOUNT]: 'Other' }),
  };
  const error =
    errors.mountId?.message ?? mountFormatError(mounts.data, mountId, format);

  return (
    <div className="border bg-muted/50 p-4">
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor="mountId">Mount</FieldLabel>
        <Controller
          name="mountId"
          control={control}
          render={({ field }) => (
            <Select
              items={items}
              value={field.value || null}
              disabled={!mounts.data || !format}
              onValueChange={(value) => {
                field.onChange(value ?? '');
                onEdit();
              }}
            >
              <SelectTrigger
                id="mountId"
                ref={field.ref}
                className="w-full bg-background"
                aria-invalid={!!error}
                aria-required
                onBlur={field.onBlur}
              >
                <SelectValue
                  placeholder={
                    !format
                      ? 'Choose a film format first'
                      : mounts.isPending
                        ? 'Loading mounts…'
                        : 'e.g. M, LTM, Nikon F…'
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {listed.map((mount) => (
                  <SelectItem key={mount.id} value={mount.id}>
                    <span className="font-mono">{mount.name}</span>
                    {mount.description && (
                      <span className="ml-auto pl-4 text-muted-foreground">
                        {mount.description}
                      </span>
                    )}
                  </SelectItem>
                ))}
                <SelectItem value={OTHER_MOUNT}>
                  Other
                  <span className="ml-auto pl-4 text-muted-foreground">
                    Mount not listed
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          )}
        />
        {mounts.isError ? (
          <FieldDescription className="text-destructive">
            Couldn't load the mounts.{' '}
            <button
              type="button"
              className="underline"
              onClick={() => void mounts.refetch()}
            >
              Retry
            </button>
          </FieldDescription>
        ) : (
          <FieldDescription>
            If yours is missing, choose Other.
          </FieldDescription>
        )}
        {error && <FieldError>{error}</FieldError>}
      </Field>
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
    register,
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
    <Field data-invalid={!!errors[field]}>
      <div className="flex items-baseline justify-between gap-2">
        <FieldLabel htmlFor={field}>{label}</FieldLabel>
        {filled[field] !== undefined && (
          <Badge id={`${field}-filled`} variant="secondary" aria-live="polite">
            Filled from the name
          </Badge>
        )}
      </div>
      <Input
        id={field}
        placeholder={placeholder}
        className="bg-background font-mono"
        aria-invalid={!!errors[field]}
        aria-required
        aria-describedby={
          filled[field] !== undefined ? `${field}-filled` : undefined
        }
        {...register(field, { onChange: markEdited(field) })}
      />
      <FieldDescription>{hint}</FieldDescription>
      {!errors[field] && readings[field] && (
        <FieldDescription>{readings[field]}</FieldDescription>
      )}
      <FieldError errors={[errors[field]]} />
    </Field>
  );

  return (
    <div className="flex flex-col gap-4 border bg-muted/50 p-4">
      <div className="border-b pb-3">
        <h3 className="font-heading text-sm font-medium">Built-in lens</h3>
        <p className="text-xs text-muted-foreground">
          Saved on the camera; it never appears among your lenses.
        </p>
      </div>

      <Field data-invalid={!!errors.builtInLensName}>
        <FieldLabel htmlFor="builtInLensName">Built-in lens name</FieldLabel>
        <Input
          id="builtInLensName"
          placeholder="e.g. Canon Lens 40mm f/1.7"
          className="bg-background"
          aria-invalid={!!errors.builtInLensName}
          aria-required
          {...register('builtInLensName', { onBlur: fillFromName })}
          onKeyDown={(event) => {
            // Enter saves: read the name first, as leaving the field would.
            if (event.key === 'Enter') fillFromName();
          }}
        />
        {fillsFromName && (
          <FieldDescription>
            Leaving this field fills the focal length and maximum aperture.
          </FieldDescription>
        )}
        <FieldError errors={[errors.builtInLensName]} />
      </Field>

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

      <Field data-invalid={!!errors.lensSerialNumber}>
        <FieldLabel htmlFor="lensSerialNumber">
          Lens serial number (optional)
        </FieldLabel>
        <Input
          id="lensSerialNumber"
          placeholder="e.g. 209481"
          className="bg-background font-mono"
          aria-invalid={!!errors.lensSerialNumber}
          {...register('lensSerialNumber')}
        />
        <FieldDescription>
          Separate from the camera serial number.
        </FieldDescription>
        <FieldError errors={[errors.lensSerialNumber]} />
      </Field>

      <ApertureMarkingsSection form={form} onEdit={onEdit} />
    </div>
  );
}
