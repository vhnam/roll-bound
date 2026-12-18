import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { EditLabForm } from '#/features/labs';

import { LabScanners } from '#/app/components/lab-scanner-provider';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('editLab') };
}

export default async function EditLabPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <LabScanners>
      <EditLabForm id={id} />
    </LabScanners>
  );
}
