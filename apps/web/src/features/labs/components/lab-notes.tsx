'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { NOTES_MAX_LENGTH } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';

import { useLabNotes } from '#/features/labs/hooks/use-lab-preference';
import type { ListedLab } from '#/features/labs/lib/lab-inventory';

import { DetailsCard } from '#/shared/components/details-card';
import { LeaveGuard } from '#/shared/components/form/leave-guard';
import { RichTextField } from '#/shared/components/form/rich-text-field';
import { SubmitButton } from '#/shared/components/form/submit-button';

const notesSchema = z.object({
  notes: z.string().max(NOTES_MAX_LENGTH, 'validation.notesMax'),
});

/** The caller's private notes on a lab, saved with their own Save. */
export function LabNotes({ lab }: { lab: ListedLab }) {
  const translate = useTranslations('labDetails.notes');
  const form = useForm({
    resolver: zodResolver(notesSchema),
    defaultValues: { notes: lab.notes ?? '' },
  });
  const notes = useLabNotes(lab, (saved) => {
    // What was typed since that save stays, as unsaved changes.
    const draft = form.getValues('notes');
    form.reset({ notes: saved });
    if (draft !== saved) form.setValue('notes', draft, { shouldDirty: true });
  });
  const { isDirty, isSubmitting } = form.formState;
  // An unconfirmed save is never clean: Save sends the notes again.
  const hasUnsavedChanges = isDirty || notes.isUnconfirmed;
  const onSubmit = form.handleSubmit(({ notes: text }) => notes.save(text));

  return (
    <DetailsCard title={translate('title')}>
      <form className="flex flex-col gap-4" onSubmit={onSubmit}>
        <RichTextField
          control={form.control}
          name="notes"
          label={translate('label')}
          description={translate('help')}
          maxLength={NOTES_MAX_LENGTH}
          variant="notes"
        />
        <LeaveGuard
          when={hasUnsavedChanges}
          isUnconfirmed={notes.isUnconfirmed}
        />
        <div className="flex justify-end gap-2">
          {notes.isUnconfirmed && (
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={notes.checkAgain}
            >
              {translate('checkAgain')}
            </Button>
          )}
          <SubmitButton
            label={translate('save')}
            isSaving={isSubmitting}
            disabled={!hasUnsavedChanges}
          />
        </div>
      </form>
    </DetailsCard>
  );
}
