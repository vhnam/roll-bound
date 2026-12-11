import type { Metadata } from 'next';

import { CameraList } from '@/features/gear/cameras';

export const metadata: Metadata = { title: 'Cameras' };

export default function CamerasPage() {
  return <CameraList />;
}
