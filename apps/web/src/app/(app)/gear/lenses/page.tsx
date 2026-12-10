import type { Metadata } from 'next';

import { LensList } from '@/features/gear/lenses';

export const metadata: Metadata = { title: 'Lenses' };

export default function LensesPage() {
  return <LensList />;
}
