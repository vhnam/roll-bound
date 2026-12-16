import type { Metadata } from 'next';
import { Suspense } from 'react';

import { LabList } from '#/features/labs';

export const metadata: Metadata = { title: 'Labs' };

export default function LabsPage() {
  return (
    <Suspense>
      <LabList />
    </Suspense>
  );
}
