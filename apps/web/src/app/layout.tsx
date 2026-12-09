import '@roll-bound/ui/globals.css';
import { ThemeProvider } from '@roll-bound/ui/providers/theme-provider';
import { fontVariables } from '@roll-bound/ui/lib/fonts';
import { cn } from 'cn';
import type { PropsWithChildren } from 'react';
import { TooltipProvider } from '@roll-bound/ui/components/tooltip';

export default function RootLayout({ children }: PropsWithChildren) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn('antialiased', fontVariables)}
    >
      <body>
        <ThemeProvider>
          <TooltipProvider>{children}</TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
