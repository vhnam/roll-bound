import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { AddRollForm } from '#/app/(user)/film/rolls/roll-form-fields';
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('addRolls') };
}

export default async function AddFilmRollPage({
  searchParams,
}: {
  searchParams: Promise<{ filmStockId?: string; resumeRoll?: string }>;
}) {
  const { filmStockId, resumeRoll } = await searchParams;
  return (
    <AddRollForm filmStockId={filmStockId} resumeRoll={resumeRoll === '1'} />
  );
}
