'use client';

import type { FilmProcess } from '@roll-bound/contracts';
import { FieldDescription } from '@roll-bound/ui/components/field';

import { useLabChoice } from '#/features/labs/hooks/use-lab-choice';
import { labServicesNote } from '#/features/labs/lib/lab-choice';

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
  const { lab } = useLabChoice(labId);
  if (!lab) return null;
  const note = labServicesNote(lab, process);
  return (
    <FieldDescription>
      {note.confirmed}
      {note.warning && <strong className="block">{note.warning}</strong>}
    </FieldDescription>
  );
}
