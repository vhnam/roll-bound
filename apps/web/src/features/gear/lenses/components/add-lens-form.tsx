'use client';

import { LensForm } from '#/features/gear/lenses/components/lens-form';
import { useAddLensForm } from '#/features/gear/lenses/hooks/use-add-lens-form';

export function AddLensForm() {
  return (
    <LensForm
      heading="Add lens"
      submitLabel="Add lens"
      controller={useAddLensForm()}
    />
  );
}
