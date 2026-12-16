'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { NOTES_MAX_LENGTH } from '@roll-bound/contracts';

import type { useLabPreference } from '#/features/labs/hooks/use-lab-preference';
import type { ListedLab } from '#/features/labs/lib/lab-inventory';

import { DetailsCard } from '#/shared/components/details-card';
import { RichTextField } from '#/shared/components/form/rich-text-field';
import { SubmitButton } from '#/shared/components/form/submit-button';

const notesSchema = z.object({
  notes: z
    .string()
    .max(NOTES_MAX_LENGTH, `Use ${NOTES_MAX_LENGTH} characters or fewer.`),
});

/** The caller's private notes on a lab, saved with their own Save. */
export function LabNotes({
  lab,
  preference,
}: {
  lab: ListedLab;
  preference: ReturnType<typeof useLabPreference>;
}) {
  const form = useForm({
    resolver: zodResolver(notesSchema),
    defaultValues: { notes: lab.notes ?? '' },
  });
  const { isDirty, isSubmitting } = form.formState;
  const onSubmit = form.handleSubmit(async ({ notes }) => {
    if (await preference.saveNotes(lab, notes)) form.reset({ notes });
  });

  return (
    <DetailsCard title="Your notes, only you can see them">
      <form className="flex flex-col gap-4" onSubmit={onSubmit}>
        <RichTextField
          control={form.control}
          name="notes"
          label="Notes"
          description="Saved to your account. This lab's other users never see them."
          maxLength={NOTES_MAX_LENGTH}
          variant="notes"
        />
        <div className="flex justify-end">
          <SubmitButton
            label="Save notes"
            isSaving={isSubmitting}
            disabled={!isDirty}
          />
        </div>
      </form>
    </DetailsCard>
  );
}
