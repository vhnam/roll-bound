import { cn } from 'cn';
import type { Metadata } from 'next';
import type { PropsWithChildren } from 'react';

import { Toaster } from '@roll-bound/ui/components/toast';
import { TooltipProvider } from '@roll-bound/ui/components/tooltip';
import { fontVariables } from '@roll-bound/ui/lib/fonts';
import { ThemeProvider } from '@roll-bound/ui/providers/theme-provider';

import { APP_NAME } from '#/shared/constants/app.constants';

import '@roll-bound/ui/globals.css';

export const metadata: Metadata = {
  // A page sets its own title as `metadata.title`; the template adds the app name.
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description:
    'Track your analog film photography: rolls, cameras, lenses, film stocks, labs and processing jobs.',
  icons: {
    icon: [
      { url: '/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
    ],
  },
};

export default function RootLayout({ children }: PropsWithChildren) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn('antialiased', fontVariables)}
    >
      <body suppressHydrationWarning>
        <ThemeProvider>
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
