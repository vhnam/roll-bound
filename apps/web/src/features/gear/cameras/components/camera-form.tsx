'use client';

import { cn } from 'cn';
import Link from 'next/link';
import { Controller } from 'react-hook-form';

import { FILM_FORMATS } from '@roll-bound/contracts';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Card, CardContent } from '@roll-bound/ui/components/card';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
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
import { Spinner } from '@roll-bound/ui/components/spinner';
import { Switch } from '@roll-bound/ui/components/switch';

import { LensTypeFields } from '#/features/gear/cameras/components/lens-type-fields';
import { ShutterSpeedsSection } from '#/features/gear/cameras/components/shutter-speeds-section';
import { FILM_FORMAT_LABELS } from '#/features/gear/cameras/constants/cameras.constants';
import type { useAddCameraForm } from '#/features/gear/cameras/hooks/use-add-camera-form';
import type { CameraFormField } from '#/features/gear/cameras/schema/camera-form.schema';
import { OwnershipSection } from '#/features/gear/common';
import { LeaveGuard } from '#/shared/components/leave-guard';

type TextFieldName = Extract<
  CameraFormField,
  'brand' | 'model' | 'nickname' | 'serialNumber'
>;

/** What useAddCameraForm and useEditCameraForm both return. */
export type CameraFormController = ReturnType<typeof useAddCameraForm>;

type CameraFormScreenProps = {
  heading: string;
  controller: CameraFormController;
  /** Where Cancel goes; no Cancel button without it. */
  cancelHref?: string;
};

/** The Add camera and Edit camera screens: the same form, saved differently. */
export function CameraFormScreen({
  heading,
  controller,
  cancelHref,
}: CameraFormScreenProps) {
  const {
    form,
    mounts,
    status,
    hasUnsavedChanges,
    isSaving,
    onSubmit,
    onChange,
    savedCamera,
  } = controller;
  const {
    register,
    control,
    watch,
    formState: { errors },
  } = form;
  const lensType = watch('lensType');

  const ownershipHint = !savedCamera
    ? 'Turn on to save it under Previously owned.'
    : savedCamera.ownership === 'owned'
      ? 'Moves to Previously owned when you save.'
      : 'Turn off and save to move it back to Owned.';

  const textField = (
    name: TextFieldName,
    label: string,
    {
      optional = false,
      placeholder,
      description,
      isCode = false,
    }: {
      optional?: boolean;
      placeholder?: string;
      description?: string;
      /** Numbers and codes, in the monospace font. */
      isCode?: boolean;
    } = {}
  ) => (
    <Field data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={name}>
        {label}
        {optional && ' (optional)'}
      </FieldLabel>
      <Input
        id={name}
        placeholder={placeholder}
        className={cn(isCode && 'font-mono')}
        aria-invalid={!!errors[name]}
        aria-required={!optional}
        {...register(name)}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldError errors={[errors[name]]} />
    </Field>
  );

  return (
    // Save comes before the fields, and Enter in a text field also saves.
    <form
      className="flex flex-col"
      onSubmit={onSubmit}
      onChange={onChange}
      noValidate
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b bg-background px-8 py-3">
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
          <Button type="submit" disabled={isSaving}>
            {isSaving && <Spinner aria-hidden data-icon="inline-start" />}
            {isSaving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </div>

      <div className="p-8">
        <Card className="pt-0">
          <h2 className="border-b bg-muted/50 px-4 py-3 font-heading text-sm font-medium">
            Body specifications
          </h2>
          <CardContent>
            <FieldGroup>
              <div className="grid grid-cols-2 gap-4">
                {textField('brand', 'Brand', { placeholder: 'e.g. Nikon' })}
                {textField('model', 'Model', { placeholder: 'e.g. S2' })}
              </div>
              <div className="grid grid-cols-2 items-start gap-4">
                {textField('nickname', 'Your name for this camera', {
                  optional: true,
                  placeholder: 'e.g. Brass Top',
                  description: 'Distinguishes copies of the same model.',
                })}
                <Field data-invalid={!!errors.format}>
                  <FieldLabel htmlFor="format">Film format</FieldLabel>
                  <Controller
                    name="format"
                    control={control}
                    render={({ field }) => (
                      <Select
                        items={FILM_FORMAT_LABELS}
                        value={field.value || null}
                        onValueChange={(value) => {
                          field.onChange(value ?? '');
                          onChange();
                        }}
                      >
                        <SelectTrigger
                          id="format"
                          ref={field.ref}
                          className="w-full"
                          aria-invalid={!!errors.format}
                          aria-required
                          onBlur={field.onBlur}
                        >
                          <SelectValue placeholder="Choose format…" />
                        </SelectTrigger>
                        <SelectContent>
                          {FILM_FORMATS.map((format) => (
                            <SelectItem key={format} value={format}>
                              {FILM_FORMAT_LABELS[format]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <FieldError errors={[errors.format]} />
                </Field>
              </div>

              {textField(
                'serialNumber',
                lensType === 'fixed' ? 'Camera serial number' : 'Serial number',
                {
                  optional: true,
                  placeholder: 'e.g. 6148204',
                  description:
                    'Saved as typed, leading zeros included, to tell copies apart.',
                  isCode: true,
                }
              )}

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

              <Field
                orientation="horizontal"
                className="items-center justify-between border-t pt-4"
              >
                <div className="flex flex-col gap-1">
                  <FieldLabel htmlFor="previouslyOwned">
                    I no longer own this
                  </FieldLabel>
                  <FieldDescription>{ownershipHint}</FieldDescription>
                </div>
                <Controller
                  name="previouslyOwned"
                  control={control}
                  render={({ field }) => (
                    <Switch
                      id="previouslyOwned"
                      inputRef={field.ref}
                      checked={field.value}
                      onCheckedChange={(checked) => {
                        field.onChange(checked);
                        onChange();
                      }}
                    />
                  )}
                />
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>
      </div>
      <LeaveGuard when={hasUnsavedChanges} />
    </form>
  );
}
