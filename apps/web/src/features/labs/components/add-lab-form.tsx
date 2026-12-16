'use client';

import { LabForm } from '#/features/labs/components/lab-form';
import { useAddLabForm } from '#/features/labs/hooks/use-add-lab-form';
import { useLabWorkspace } from '#/features/labs/hooks/use-lab-workspace';

export function AddLabForm({ returnToRoll }: { returnToRoll?: string } = {}) {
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
