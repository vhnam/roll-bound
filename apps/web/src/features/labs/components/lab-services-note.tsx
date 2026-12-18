'use client';

import { useTranslations } from 'next-intl';

import type { FilmProcess } from '@roll-bound/contracts';
import { FieldDescription } from '@roll-bound/ui/components/field';

import { useLabChoice } from '#/features/labs/hooks/use-lab-choice';
import { labServicesNote } from '#/features/labs/lib/lab-choice';

import { useLabels } from '#/shared/hooks/use-labels';

/**
 * The development lab's confirmed services, beside the process and push/pull
 * fields. A reference only: an unconfirmed process still saves.
 */
export function LabServicesNote({
  labId,
  process,
}: {
  labId: string | null | undefined;
  process: FilmProcess | null | undefined;
}) {
  const translate = useTranslations('labDetails.services');
  const labels = useLabels();
  const { lab } = useLabChoice(labId);
  if (!lab) return null;
  const note = labServicesNote(lab, process);
  const processes = note.processes
    ? note.processes.map(labels.process).join(', ')
    : translate('developmentNotRecorded');
  return (
    <FieldDescription>
      {translate('confirmed', {
        processes,
        pushPull: translate(`answer.${note.pushPull}`),
      })}
      {note.isUnconfirmed && (
        <strong className="block">{translate('warning')}</strong>
      )}
    </FieldDescription>
  );
}
