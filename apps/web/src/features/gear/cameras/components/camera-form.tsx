'use client';

import { cn } from 'cn';
import Link from 'next/link';

import { FILM_FORMATS } from '@roll-bound/contracts';
import { buttonVariants } from '@roll-bound/ui/components/button';
import { Card, CardContent } from '@roll-bound/ui/components/card';
import { FieldGroup } from '@roll-bound/ui/components/field';

import { LensTypeFields } from '#/features/gear/cameras/components/lens-type-fields';
import { ShutterSpeedsSection } from '#/features/gear/cameras/components/shutter-speeds-section';
import { FILM_FORMAT_LABELS } from '#/features/gear/cameras/constants/cameras.constants';
import type { useAddCameraForm } from '#/features/gear/cameras/hooks/use-add-camera-form';
import {
  OwnershipSection,
  type GearEditSave,
  SaveConflictNotice,
} from '#/features/gear/common';

import { FieldNotesContext } from '#/shared/components/form/field-note';
import { InputField } from '#/shared/components/form/input-field';
import { LeaveGuard } from '#/shared/components/form/leave-guard';
import {
  SelectField,
  selectOptions,
} from '#/shared/components/form/select-field';
import { SubmitButton } from '#/shared/components/form/submit-button';
import { SwitchField } from '#/shared/components/form/switch-field';

/** What useAddCameraForm and useEditCameraForm both return. */
export type CameraFormController = ReturnType<typeof useAddCameraForm> & {
  isUnconfirmed?: boolean;
  isSaveBlocked?: boolean;
  edit?: GearEditSave;
};

const NO_NOTES = {};

type CameraFormProps = {
  heading: string;
  /** What the submit button does, such as "Save changes". */
  submitLabel: string;
  controller: CameraFormController;
  /** Where Cancel goes; no Cancel button without it. */
  cancelHref?: string;
};

/** The Add camera and Edit camera screens: the same form, saved differently. */
export function CameraForm({
  heading,
  submitLabel,
  controller,
  cancelHref,
}: CameraFormProps) {
  const {
    form,
    mounts,
    status,
    hasUnsavedChanges,
    isSaving,
    onSubmit,
    onChange,
    isUnconfirmed,
    isSaveBlocked,
    edit,
    savedCamera,
  } = controller;
  const { control, watch } = form;
  const lensType = watch('lensType');

  const ownershipHint = !savedCamera
    ? 'Turn on to save it under Previously owned.'
    : savedCamera.ownership === 'owned'
      ? 'Moves to Previously owned when you save.'
      : 'Turn off and save to move it back to Owned.';

  return (
    <FieldNotesContext value={edit?.notes ?? NO_NOTES}>
      {/* Save comes before the fields, and Enter in a text field also saves. */}
      <form
        className="flex flex-col"
        onSubmit={onSubmit}
        onChange={onChange}
        noValidate
      >
        <div className="sticky top-0 z-10 flex h-12 shrink-0 items-center justify-between gap-4 border-b bg-background px-8">
          <h1 className="truncate font-heading text-2xl">{heading}</h1>
          <div className="flex items-center gap-3">
            <p
              role="status"
              className={cn(
                'text-xs',
                status?.isError ? 'text-destructive' : 'text-muted-foreground'
              )}
            >
              {status?.text}
            </p>
            {cancelHref && (
              <Link
                href={cancelHref}
                className={buttonVariants({ variant: 'outline' })}
              >
                Cancel
              </Link>
            )}
            <SubmitButton
              label={submitLabel}
              isSaving={isSaving}
              disabled={isSaveBlocked}
            />
          </div>
        </div>

        <div className="p-8">
          {edit && <SaveConflictNotice edit={edit} />}
          <Card className="pt-0">
            <h2 className="border-b border-l-2 border-l-primary bg-primary/10 px-4 py-3 font-heading text-sm font-medium">
              Body specifications
            </h2>
            <CardContent>
              <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                  <InputField
                    control={control}
                    name="brand"
                    label="Brand"
                    placeholder="e.g. Nikon"
                    aria-required
                  />
                  <InputField
                    control={control}
                    name="model"
                    label="Model"
                    placeholder="e.g. S2"
                    aria-required
                  />
                </div>
                <div className="grid grid-cols-2 items-start gap-4">
                  <InputField
                    control={control}
                    name="nickname"
                    label="Your name for this camera (optional)"
                    placeholder="e.g. Brass Top"
                    description="Distinguishes copies of the same model."
                  />
                  <SelectField
                    control={control}
                    name="format"
                    label="Film format"
                    options={selectOptions(FILM_FORMATS, FILM_FORMAT_LABELS)}
                    placeholder="Choose format…"
                    required
                    onValueChange={onChange}
                  />
                </div>

                <InputField
                  control={control}
                  name="serialNumber"
                  label={`${lensType === 'fixed' ? 'Camera serial number' : 'Serial number'} (optional)`}
                  placeholder="e.g. 6148204"
                  description="Saved as typed, leading zeros included, to tell copies apart."
                  className="font-mono"
                />

                <LensTypeFields
                  form={form}
                  mounts={mounts}
                  savedCamera={savedCamera}
                  onEdit={onChange}
                />

                <ShutterSpeedsSection form={form} onEdit={onChange} />
                <OwnershipSection
                  form={form}
                  title="Purchase, condition and notes"
                  includeSerialNumber={false}
                  onEdit={onChange}
                />

                <SwitchField
                  control={control}
                  name="previouslyOwned"
                  label="I no longer own this"
                  description={ownershipHint}
                  className="items-center justify-between border-t pt-4"
                  onValueChange={onChange}
                />
              </FieldGroup>
            </CardContent>
          </Card>
        </div>
        <LeaveGuard when={hasUnsavedChanges} isUnconfirmed={isUnconfirmed} />
      </form>
    </FieldNotesContext>
  );
}
