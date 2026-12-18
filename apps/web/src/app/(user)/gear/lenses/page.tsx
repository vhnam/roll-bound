import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { LensList } from '#/features/gear/lenses';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('lenses.meta'))('list') };
}

export default function LensesPage() {
  // The list reads its filters from the query string, which is known only at request time.
  return (
    <Suspense>
      <LensList />
    </Suspense>
  );
}
