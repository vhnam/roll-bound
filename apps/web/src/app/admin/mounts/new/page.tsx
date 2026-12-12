import type { Metadata } from 'next';

import { AddMountForm } from '#/features/gear/mounts';

export const metadata: Metadata = { title: 'Add mount · Admin' };

export default function AddMountPage() {
  return <AddMountForm />;
}
