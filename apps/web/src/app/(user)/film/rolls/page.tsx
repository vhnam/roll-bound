import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { FilmRollList } from '#/features/film-rolls';
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('filmRolls') };
}

export default function FilmRollsPage() {
  return (
    <Suspense>
      <FilmRollList />
    </Suspense>
  );
}
