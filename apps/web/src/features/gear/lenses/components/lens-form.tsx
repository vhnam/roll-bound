'use client';

import { cn } from 'cn';
import Link from 'next/link';

import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Card, CardContent } from '@roll-bound/ui/components/card';
import { FieldGroup } from '@roll-bound/ui/components/field';
import { Spinner } from '@roll-bound/ui/components/spinner';

import {
  ApertureMarkingsSection,
  OwnershipSection,
} from '#/features/gear/common';
import { OTHER_MOUNT } from '#/features/gear/lenses/constants/lenses.constants';
import type { useAddLensForm } from '#/features/gear/lenses/hooks/use-add-lens-form';
import { InputField } from '#/shared/components/form/input-field';
import { SelectField } from '#/shared/components/form/select-field';
import { SwitchField } from '#/shared/components/form/switch-field';
import { LeaveGuard } from '#/shared/components/leave-guard';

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
  const { control } = form;
  // Other last.
  const mountOptions = [
    ...(mounts.data ?? []).map((mount) => ({
      value: mount.id,
      label: mount.name,
    })),
    { value: OTHER_MOUNT, label: 'Other' },
  ];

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
                  placeholder="e.g. Nikkor 50mm f/1.8"
                  description="Type it as written on the lens."
                  aria-required
                />
              </div>
              <InputField
                control={control}
                name="nickname"
                label="Your name for this lens (optional)"
                placeholder="e.g. Dad's fifty"
                description="Used as the lens title in lists."
              />
              <div className="grid grid-cols-2 gap-4">
                <InputField
                  control={control}
                  name="focalLength"
                  label="Focal length (mm)"
                  placeholder="50 or 35-70"
                  description="Prime: 50. Zoom: 35-70."
                  className="font-mono"
                  aria-required
                />
                <InputField
                  control={control}
                  name="maxAperture"
                  label="Maximum aperture"
                  placeholder="1.8 or 3.5-4.5"
                  description="One value: 2.8. Variable: 3.5-4.5."
                  className="font-mono"
                  aria-required
                />
              </div>

              <SelectField
                control={control}
                name="mountId"
                label="Mount"
                options={mountOptions}
                placeholder={
                  mounts.isPending ? 'Loading mounts…' : 'e.g. M, LTM, Nikon F…'
                }
                disabled={!mounts.data}
                required
                onValueChange={onChange}
                descriptionClassName={
                  mounts.isError ? 'text-destructive' : undefined
                }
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

              <ApertureMarkingsSection form={form} onEdit={onChange} />
              <OwnershipSection
                form={form}
                title="Ownership & condition (optional)"
                onEdit={onChange}
              />

              <SwitchField
                control={control}
                name="previouslyOwned"
                label="I no longer own this"
                description="Turn on to save it under Previously owned."
                className="items-center justify-between border-t pt-4"
                onValueChange={onChange}
              />
            </FieldGroup>
          </CardContent>
        </Card>
      </div>
      <LeaveGuard when={hasUnsavedChanges} />
    </form>
  );
}
