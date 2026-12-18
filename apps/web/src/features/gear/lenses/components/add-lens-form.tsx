'use client';

import { useTranslations } from 'next-intl';

import { LensForm } from '#/features/gear/lenses/components/lens-form';
import { useAddLensForm } from '#/features/gear/lenses/hooks/use-add-lens-form';

export function AddLensForm() {
  const translate = useTranslations('lenses.form');
  return (
    <LensForm
      heading={translate('addTitle')}
      submitLabel={translate('addTitle')}
      controller={useAddLensForm()}
    />
  );
}
