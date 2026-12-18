import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { AddCatalogLabForm } from '#/features/labs/admin';

import { requireAdmin } from '#/server/auth/session';

import { LabScanners } from '#/app/components/lab-scanner-provider';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('adminMeta'))('addLab') };
}

export default async function Page() {
  await requireAdmin();
  return (
    <LabScanners>
      <AddCatalogLabForm />
    </LabScanners>
  );
}
