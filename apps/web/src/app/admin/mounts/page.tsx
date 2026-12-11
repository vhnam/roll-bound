import type { Metadata } from 'next';

import { MountList } from '#/features/gear/mounts';

export const metadata: Metadata = { title: 'Mounts · Admin' };

export default function AdminMountsPage() {
  return <MountList />;
}
