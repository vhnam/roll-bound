import type { Metadata } from 'next';

import { AddCameraForm } from '@/features/gear/cameras';

export const metadata: Metadata = { title: 'Add camera' };

export default function AddCameraPage() {
  return <AddCameraForm />;
}
