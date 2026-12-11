import type { Metadata } from 'next';

import { LensDetails } from '#/features/gear/lenses';

export const metadata: Metadata = { title: 'Lens' };

export default async function LensPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <LensDetails id={id} />;
}
