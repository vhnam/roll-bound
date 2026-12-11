'use client';

import { cn } from 'cn';
import Link from 'next/link';
import { Controller } from 'react-hook-form';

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

import {
  ApertureMarkingsSection,
  OwnershipSection,
} from '#/features/gear/common';
import { OTHER_MOUNT } from '#/features/gear/lenses/constants/lenses.constants';
import type { useAddLensForm } from '#/features/gear/lenses/hooks/use-add-lens-form';
import type { LensFormField } from '#/features/gear/lenses/schema/lens-form.schema';
import { LeaveGuard } from '#/shared/components/leave-guard';

type TextFieldName = Extract<
  LensFormField,
  'brand' | 'model' | 'nickname' | 'focalLength' | 'maxAperture'
>;

/** What useAddLensForm and useEditLensForm both return. */
export type LensFormController = ReturnType<typeof useAddLensForm>;

type LensFormScreenProps = {
  heading: string;
  controller: LensFormController;
  /** Where Cancel goes; no Cancel button without it. */
  cancelHref?: string;
};

/** The Add lens and Edit lens screens: the same form, saved differently. */
export function LensFormScreen({
  heading,
  controller,
  cancelHref,
}: LensFormScreenProps) {
  const {
    form,
    mounts,
    status,
    hasUnsavedChanges,
    isSaving,
    onSubmit,
    onChange,
  } = controller;
  const {
    register,
    control,
    formState: { errors },
  } = form;
  // The select's labels by value; Other last.
  const mountItems: Record<string, string> = {
    ...Object.fromEntries(
      (mounts.data ?? []).map((mount) => [mount.id, mount.name])
    ),
    [OTHER_MOUNT]: 'Other',
  };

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
            Specifications
          </h2>
          <CardContent>
            <FieldGroup>
              <div className="grid grid-cols-2 gap-4">
                {textField('brand', 'Brand', { placeholder: 'e.g. Nikon' })}
                {textField('model', 'Model', {
                  placeholder: 'e.g. Nikkor 50mm f/1.8',
                  description: 'Type it as written on the lens.',
                })}
              </div>
              {textField('nickname', 'Your name for this lens', {
                optional: true,
                placeholder: "e.g. Dad's fifty",
                description: 'Used as the lens title in lists.',
              })}
              <div className="grid grid-cols-2 gap-4">
                {textField('focalLength', 'Focal length (mm)', {
                  placeholder: '50 or 35-70',
                  description: 'Prime: 50. Zoom: 35-70.',
                  isCode: true,
                })}
                {textField('maxAperture', 'Maximum aperture', {
                  placeholder: '1.8 or 3.5-4.5',
                  description: 'One value: 2.8. Variable: 3.5-4.5.',
                  isCode: true,
                })}
              </div>

              <Field data-invalid={!!errors.mountId}>
                <FieldLabel htmlFor="mountId">Mount</FieldLabel>
                <Controller
                  name="mountId"
                  control={control}
                  render={({ field }) => (
                    <Select
                      items={mountItems}
                      value={field.value || null}
                      disabled={!mounts.data}
                      onValueChange={(value) => {
                        field.onChange(value ?? '');
                        onChange();
                      }}
                    >
                      <SelectTrigger
                        id="mountId"
                        ref={field.ref}
                        className="w-full"
                        aria-invalid={!!errors.mountId}
                        aria-required
                        onBlur={field.onBlur}
                      >
                        <SelectValue
                          placeholder={
                            mounts.isPending
                              ? 'Loading mounts…'
                              : 'e.g. M, LTM, Nikon F…'
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(mountItems).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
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
                <FieldError errors={[errors.mountId]} />
              </Field>

              <ApertureMarkingsSection form={form} onEdit={onChange} />
              <OwnershipSection
                form={form}
                title="Ownership & condition (optional)"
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
                  <FieldDescription>
                    Turn on to save it under Previously owned.
                  </FieldDescription>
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
