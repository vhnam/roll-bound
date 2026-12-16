import type { Metadata } from 'next';

import { EditLabForm } from '#/features/labs';

import { LabScanners } from '#/app/components/lab-scanner-provider';

export const metadata: Metadata = { title: 'Edit lab' };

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
