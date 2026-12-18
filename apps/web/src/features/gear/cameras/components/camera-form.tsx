'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { FILM_FORMATS } from '@roll-bound/contracts';
import { Badge } from '@roll-bound/ui/components/badge';
import { buttonVariants } from '@roll-bound/ui/components/button';
import { Card, CardContent } from '@roll-bound/ui/components/card';
import { FieldGroup } from '@roll-bound/ui/components/field';

import { LensTypeFields } from '#/features/gear/cameras/components/lens-type-fields';
import { ShutterSpeedsSection } from '#/features/gear/cameras/components/shutter-speeds-section';
import type { useAddCameraForm } from '#/features/gear/cameras/hooks/use-add-camera-form';
import {
  OwnershipSection,
  type GearEditSave,
  SaveConflictNotice,
  useGearText,
} from '#/features/gear/common';

import { SignInLink } from '#/shared/components/auth/sign-in-link';
import { FieldNotesContext } from '#/shared/components/form/field-note';
import { InputField } from '#/shared/components/form/input-field';
import { LeaveGuard } from '#/shared/components/form/leave-guard';
import {
  SelectField,
  selectOptions,
} from '#/shared/components/form/select-field';
import { SubmitButton } from '#/shared/components/form/submit-button';
import { SwitchField } from '#/shared/components/form/switch-field';
import { useFilmFormatLabels } from '#/shared/hooks/use-film-format-labels';

/** What useAddCameraForm and useEditCameraForm both return. */
export type CameraFormController = ReturnType<typeof useAddCameraForm> & {
  isUnconfirmed?: boolean;
  isSaveBlocked?: boolean;
  edit?: GearEditSave;
};

const NO_NOTES = {};

type CameraFormProps = {
  heading: string;
  /** Brand and model, under a heading that is the photographer's own name. */
  subtitle?: string | null;
  /** What the submit button does, such as "Save changes". */
  submitLabel: string;
  controller: CameraFormController;
  /** Where Cancel goes; no Cancel button without it. */
  cancelHref?: string;
};

/** The Add camera and Edit camera screens: the same form, saved differently. */
export function CameraForm({
  heading,
  subtitle,
  submitLabel,
  controller,
  cancelHref,
}: CameraFormProps) {
  const translate = useTranslations('cameras.form');
  const translateCommon = useTranslations('common');
  const { ownershipHint } = useGearText();
  const formats = useFilmFormatLabels();
  const {
    form,
    mounts,
    status,
    hasUnsavedChanges,
    isSaving,
    onSubmit,
    onChange,
    isSending,
    isUnconfirmed,
    isSaveBlocked,
    edit,
    savedCamera,
  } = controller;
  const { control, watch } = form;
  const lensType = watch('lensType');

  return (
    <FieldNotesContext value={edit?.notes ?? NO_NOTES}>
      {/* Save comes before the fields, and Enter in a text field also saves. */}
      <form
        className="flex flex-col"
        onSubmit={onSubmit}
        onChange={onChange}
        noValidate
      >
        <div className="sticky top-12 z-10 flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b bg-background px-8 py-1">
          <h1 className="min-w-0 flex-1 truncate font-heading text-2xl">
            {heading}
          </h1>
          <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-3">
            {status && (
              <Badge
                role="status"
                variant={status.isError ? 'destructive' : 'outline'}
                className="h-auto max-w-md wrap-break-word whitespace-normal"
              >
                {status.text}
              </Badge>
            )}
            {status?.needsSignIn && <SignInLink />}
            {cancelHref && (
              <Link
                href={cancelHref}
                className={buttonVariants({ variant: 'outline' })}
              >
                {translateCommon('cancel')}
              </Link>
            )}
            <SubmitButton
              label={submitLabel}
              isSaving={isSaving}
              disabled={isSaveBlocked}
            />
          </div>
        </div>

        <div
          className="p-8 [&_button]:scroll-mt-28 [&_input]:scroll-mt-28 [&_textarea]:scroll-mt-28 **:[[contenteditable=true]]:scroll-mt-28"
          inert={isSending}
        >
          {subtitle && (
            <p className="-mt-4 mb-4 text-muted-foreground">{subtitle}</p>
          )}
          {edit && <SaveConflictNotice edit={edit} />}
          <Card className="pt-0">
            <h2 className="border-b border-l-2 border-l-primary bg-primary/10 px-4 py-3 font-heading text-sm font-medium">
              {translate('specifications')}
            </h2>
            <CardContent>
              <FieldGroup>
                <div className="grid grid-cols-2 gap-4">
                  <InputField
                    control={control}
                    name="brand"
                    label={translate('brand')}
                    placeholder={translate('brandPlaceholder')}
                    aria-required
                  />
                  <InputField
                    control={control}
                    name="model"
                    label={translate('model')}
                    placeholder={translate('modelPlaceholder')}
                    aria-required
                  />
                </div>
                <div className="grid grid-cols-2 items-start gap-4">
                  <InputField
                    control={control}
                    name="nickname"
                    label={translate('nickname')}
                    placeholder={translate('nicknamePlaceholder')}
                    description={translate('nicknameHint')}
                  />
                  <SelectField
                    control={control}
                    name="format"
                    label={translate('format')}
                    options={selectOptions(FILM_FORMATS, formats)}
                    placeholder={translate('formatPlaceholder')}
                    required
                    onValueChange={onChange}
                  />
                </div>

                <LensTypeFields
                  form={form}
                  mounts={mounts}
                  savedCamera={savedCamera}
                  onEdit={onChange}
                />

                <InputField
                  control={control}
                  name="serialNumber"
                  label={
                    lensType === 'fixed'
                      ? translate('cameraSerial')
                      : translate('serial')
                  }
                  placeholder={translate('serialPlaceholder')}
                  description={translate('serialHint')}
                  className="font-mono"
                />
                <ShutterSpeedsSection form={form} onEdit={onChange} />
                <OwnershipSection form={form} onEdit={onChange} />

                <SwitchField
                  control={control}
                  name="previouslyOwned"
                  label={translate('previouslyOwned')}
                  description={ownershipHint(savedCamera)}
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
