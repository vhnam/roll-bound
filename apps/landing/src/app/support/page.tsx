import type { Metadata } from 'next';

import { SupportPage } from '#/features/info';

export const metadata: Metadata = {
  title: 'Support · Rollbound',
  description: 'Get help with Rollbound or send feedback.',
};

export default function Page() {
  return <SupportPage />;
}
