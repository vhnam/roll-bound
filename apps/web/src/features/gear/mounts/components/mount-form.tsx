'use client';

import Link from 'next/link';

import { MOUNT_DESCRIPTION_MAX_LENGTH } from '@roll-bound/contracts';
import { Badge } from '@roll-bound/ui/components/badge';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Card, CardContent } from '@roll-bound/ui/components/card';
import { FieldGroup } from '@roll-bound/ui/components/field';

import { ADMIN_MOUNTS_PATH } from '#/features/gear/mounts/constants/mounts.constants';
import type { useAddMountForm } from '#/features/gear/mounts/hooks/use-add-mount-form';

import { InputField } from '#/shared/components/form/input-field';
import { LeaveGuard } from '#/shared/components/form/leave-guard';
import { RichTextField } from '#/shared/components/form/rich-text-field';
import { SubmitButton } from '#/shared/components/form/submit-button';

/** What useAddMountForm and useEditMountForm both return. */
export type MountFormController = ReturnType<typeof useAddMountForm>;

type MountFormProps = {
  heading: string;
  /** What the submit button does: "Add mount" or "Save changes". */
  submitLabel: string;
  controller: MountFormController;
  /** Edit only: Delete, in its own area below the form. */
  onDelete?: () => void;
};

/** The Add mount and Edit mount screens: the same form, saved differently. */
export function MountForm({
  heading,
  submitLabel,
  controller,
  onDelete,
}: MountFormProps) {
  const { form, status, hasUnsavedChanges, isSaving, onSubmit, onChange } =
    controller;
  const { control } = form;

  return (
    <div className="flex flex-col">
      {/* Save comes before the fields, and Enter in the name field also saves. */}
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
            <Link
              href={ADMIN_MOUNTS_PATH}
              className={buttonVariants({ variant: 'outline' })}
            >
              Cancel
            </Link>
            <SubmitButton label={submitLabel} isSaving={isSaving} />
          </div>
        </div>

        <div className="p-8">
          <Card className="pt-0">
            <h2 className="border-b border-l-2 border-l-primary bg-primary/10 px-4 py-3 font-heading text-sm font-medium">
              Mount
            </h2>
            <CardContent>
              <FieldGroup>
                <InputField
                  control={control}
                  name="name"
                  label="Name"
                  placeholder="e.g. Leica M"
                  description="Every photographer sees this name."
                  aria-required
                />
                <RichTextField
                  control={control}
                  name="description"
                  label="Description (optional)"
                  placeholder="e.g. Leica rangefinder bayonet, 1954 to today."
                  description="Shown beside the name when a photographer chooses a mount."
                  maxLength={MOUNT_DESCRIPTION_MAX_LENGTH}
                  onValueChange={onChange}
                />
              </FieldGroup>
            </CardContent>
          </Card>
        </div>
      </form>

      {onDelete && (
        <div className="px-8 pb-8">
          <Card>
            <CardContent className="flex items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground">
                Deleting removes the mount from every list. A mount that gear
                uses cannot be deleted.
              </p>
              <Button variant="destructive" onClick={onDelete}>
                Delete mount
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      <LeaveGuard when={hasUnsavedChanges} />
    </div>
  );
}
