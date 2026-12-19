'use client';

import { useSearchParams } from 'next/navigation';

import { LabForm } from '#/features/labs/components/lab-form';
import { useAddLabForm } from '#/features/labs/hooks/use-add-lab-form';
import { useLabText } from '#/features/labs/hooks/use-lab-workspace';

import { returnUrl } from '#/shared/lib/form/return-draft';

const ROLL_PATH = /^\/film\/rolls\/(new|[0-9a-f-]+(?:\/edit)?)$/i;

export function AddLabForm() {
  // Read on the client: coming back from Add scanner restores the query here only.
  const requested = useSearchParams().get('returnToRoll');
  const returnToRoll =
    requested && ROLL_PATH.test(requested) ? requested : undefined;
  const { addLabel } = useLabText();
  return (
    <LabForm
      heading={addLabel}
      submitLabel={addLabel}
      controller={useAddLabForm(returnToRoll)}
      cancelHref={returnToRoll ? returnUrl(returnToRoll) : undefined}
    />
  );
}
