import type { Metadata } from 'next';

import { AddLabForm } from '#/features/labs';

export const metadata: Metadata = { title: 'Add lab' };

export default function AddLabPage() {
  return <AddLabForm />;
}
