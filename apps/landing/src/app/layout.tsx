import { cn } from 'cn';
import type { Metadata } from 'next';
import type { PropsWithChildren } from 'react';

import { fontVariables } from '@roll-bound/ui/lib/fonts';
import { ThemeProvider } from '@roll-bound/ui/providers/theme-provider';

import { env } from '#/shared/lib/env';

import '@roll-bound/ui/globals.css';

const title = 'Rollbound · Know where every roll is';
const description =
  'A logbook for film photographers: your cameras, lenses and film, the roll in each camera, and the lab that has your film.';

export const metadata: Metadata = {
  metadataBase: env.NEXT_PUBLIC_SITE_URL
    ? new URL(env.NEXT_PUBLIC_SITE_URL)
    : undefined,
  title,
  description,
  icons: {
    icon: [
      { url: '/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
    ],
  },
  openGraph: { title, description, siteName: 'Rollbound', type: 'website' },
};

export default function RootLayout({ children }: PropsWithChildren) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn('antialiased', fontVariables)}
    >
      {/* Browser extensions (Grammarly) add attributes to <body> before hydration. */}
      <body suppressHydrationWarning className="bg-amber-50 dark:bg-background">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
