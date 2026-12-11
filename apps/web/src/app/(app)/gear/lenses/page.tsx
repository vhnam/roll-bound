import type { Metadata } from 'next';
import { Suspense } from 'react';

import { LensList } from '#/features/gear/lenses';

export const metadata: Metadata = { title: 'Lenses' };

export default function LensesPage() {
  // The list reads its filters from the query string, which is known only at request time.
  return (
    <Suspense>
      <LensList />
    </Suspense>
  );
}
