'use client';

import { useTranslations } from 'next-intl';

import { MountForm } from '#/features/gear/mounts/components/mount-form';
import { useAddMountForm } from '#/features/gear/mounts/hooks/use-add-mount-form';

export function AddMountForm() {
  const translate = useTranslations('mounts');
  return (
    <MountForm
      heading={translate('add')}
      submitLabel={translate('add')}
      controller={useAddMountForm()}
    />
  );
}
