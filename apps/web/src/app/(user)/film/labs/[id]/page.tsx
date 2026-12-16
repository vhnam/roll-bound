import type { Metadata } from 'next';

import { LabDetails } from '#/features/labs';

export const metadata: Metadata = { title: 'Lab' };

export default async function LabPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <LabDetails id={id} />;
}
