import type { Metadata } from 'next';

import { PrivacyPage } from '#/features/info';

export const metadata: Metadata = {
  title: 'Privacy · Rollbound',
  description: 'What Rollbound stores about you and what you can do about it.',
};

export default function Page() {
  return <PrivacyPage />;
}
