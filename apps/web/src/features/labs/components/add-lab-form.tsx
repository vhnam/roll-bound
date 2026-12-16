'use client';

import { useSearchParams } from 'next/navigation';

import { LabForm } from '#/features/labs/components/lab-form';
import { useAddLabForm } from '#/features/labs/hooks/use-add-lab-form';
import { useLabWorkspace } from '#/features/labs/hooks/use-lab-workspace';

const ROLL_PATH = /^\/film\/rolls\/(new|[0-9a-f-]+(?:\/edit)?)$/i;

export function AddLabForm() {
  // Read on the client: coming back from Add scanner restores the query here only.
  const requested = useSearchParams().get('returnToRoll');
  const returnToRoll =
    requested && ROLL_PATH.test(requested) ? requested : undefined;
  const workspace = useLabWorkspace();
  return (
    <LabForm
      heading={workspace.addLabel}
      submitLabel={workspace.addLabel}
      controller={useAddLabForm(returnToRoll)}
      cancelHref={returnToRoll ? `${returnToRoll}?resumeRoll=1` : undefined}
    />
  );
}
