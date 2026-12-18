import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { ScannerList } from '#/features/scanners/components/scanner-list';
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('meta'))('scanners') };
}
export default function ScannersPage() {
  return (
    <Suspense>
      <ScannerList />
    </Suspense>
  );
}
