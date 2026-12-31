import type { Metadata } from 'next';

import { TermsPage } from '#/features/info';

export const metadata: Metadata = {
  title: 'Terms of Service · Rollbound',
  description: 'The terms for using Rollbound.',
};

export default function Page() {
  return <TermsPage />;
}
