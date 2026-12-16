import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ScannerList } from '#/features/scanners/components/scanner-list';
export const metadata: Metadata = { title: 'Scanners' };
export default function ScannersPage() {
  return (
    <Suspense>
      <ScannerList />
    </Suspense>
  );
}
