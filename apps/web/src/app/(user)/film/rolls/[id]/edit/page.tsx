import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { EditRollWithScans } from './edit-roll-with-scans';
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('editRoll') };
}

export default async function EditFilmRollPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ filmStockId?: string }>;
}) {
  const { id } = await params;
  const { filmStockId } = await searchParams;
  return <EditRollWithScans id={id} filmStockId={filmStockId} />;
}
