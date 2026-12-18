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
  searchParams: Promise<{ filmStockId?: string; resumeRoll?: string }>;
}) {
  const { id } = await params;
  const { filmStockId, resumeRoll } = await searchParams;
  return (
    <EditRollWithScans
      id={id}
      filmStockId={filmStockId}
      resumeRoll={resumeRoll === '1'}
    />
  );
}
