import type { Metadata } from 'next';
import { Suspense } from 'react';

import { CameraList } from '@/features/gear/cameras';

export const metadata: Metadata = { title: 'Cameras' };

export default function CamerasPage() {
  // The list reads its filters from the query string, which is known only at request time.
  return (
    <Suspense>
      <CameraList />
    </Suspense>
  );
}
