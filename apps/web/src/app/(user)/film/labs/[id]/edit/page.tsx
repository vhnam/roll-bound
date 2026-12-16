import type { Metadata } from 'next';

import { EditLabForm } from '#/features/labs';

export const metadata: Metadata = { title: 'Edit lab' };

export default async function EditLabPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditLabForm id={id} />;
}
