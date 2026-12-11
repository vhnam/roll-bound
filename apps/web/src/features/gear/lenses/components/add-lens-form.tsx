'use client';

import { LensFormScreen } from '#/features/gear/lenses/components/lens-form';
import { useAddLensForm } from '#/features/gear/lenses/hooks/use-add-lens-form';

export function AddLensForm() {
  return (
    <LensFormScreen
      heading="Add lens"
      submitLabel="Add lens"
      controller={useAddLensForm()}
    />
  );
}
