import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { EditCatalogLabForm } from '#/features/labs/admin';

import { requireAdmin } from '#/server/auth/session';

import { LabScanners } from '#/app/components/lab-scanner-provider';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('adminMeta'))('editLab') };
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  return (
    <LabScanners>
      <EditCatalogLabForm id={id} />
    </LabScanners>
  );
}
