import type { Metadata } from 'next';

import { EditLensForm } from '@/features/gear/lenses';

export const metadata: Metadata = { title: 'Edit lens' };

export default async function EditLensPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditLensForm id={id} />;
}
