import { cn } from 'cn';
import type { PropsWithChildren } from 'react';

import { fontVariables } from '@roll-bound/ui/lib/fonts';
import { ThemeProvider } from '@roll-bound/ui/providers/theme-provider';

import '@roll-bound/ui/globals.css';

export default function RootLayout({ children }: PropsWithChildren) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn('antialiased', fontVariables)}
    >
      {/* Browser extensions (Grammarly) add attributes to <body> before hydration. */}
      <body suppressHydrationWarning>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
