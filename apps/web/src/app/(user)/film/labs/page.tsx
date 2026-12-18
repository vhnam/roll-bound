import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { LabList } from '#/features/labs';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('labs') };
}

export default function LabsPage() {
  return (
    <Suspense>
      <LabList />
    </Suspense>
  );
}
