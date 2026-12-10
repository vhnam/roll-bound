import type { Metadata } from 'next';

import { AddLensForm } from '@/features/gear/lenses';

export const metadata: Metadata = { title: 'Add lens' };

export default function AddLensPage() {
  return <AddLensForm />;
}
