'use client';

import { ThemeProvider as NextThemesProvider } from 'next-themes';
import type { ComponentProps } from 'react';
import { flushSync } from 'react-dom';

/** Cross-fades the page while `apply` changes the theme, unless motion is reduced. */
function withThemeTransition(apply: () => void) {
  if (
    !document.startViewTransition ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    apply();
    return;
  }
  // flushSync: the new theme must be on the page when the callback returns.
  document.startViewTransition(() => flushSync(apply));
}

function ThemeProvider({
  children,
  ...props
}: ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      // The theme script only has to run from the server HTML. On the client a
      // non-JS type makes React treat it as a data block instead of warning.
      scriptProps={
        typeof window === 'undefined' ? undefined : { type: 'text/plain' }
      }
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}

export { ThemeProvider, withThemeTransition };
