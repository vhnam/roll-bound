import { cn } from 'cn';
import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import type { PropsWithChildren } from 'react';

import { Toaster } from '@roll-bound/ui/components/toast';
import { TooltipProvider } from '@roll-bound/ui/components/tooltip';
import { fontVariables } from '@roll-bound/ui/lib/fonts';
import { ThemeProvider } from '@roll-bound/ui/providers/theme-provider';
import { UiMessagesProvider } from '@roll-bound/ui/providers/ui-messages';

import { APP_NAME } from '#/shared/constants/app.constants';

import '@roll-bound/ui/globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const translate = await getTranslations('meta');
  return {
    // A page sets its own title as `metadata.title`; the template adds the app name.
    title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
    description: translate('description'),
    icons: {
      icon: [
        { url: '/favicon-16.png', sizes: '16x16', type: 'image/png' },
        { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
      ],
    },
  };
}

export default async function RootLayout({ children }: PropsWithChildren) {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={cn('antialiased', fontVariables)}
    >
      <body suppressHydrationWarning>
        <NextIntlClientProvider>
          <UiMessagesProvider messages={messages.ui}>
            <ThemeProvider>
              <TooltipProvider>{children}</TooltipProvider>
              <Toaster />
            </ThemeProvider>
          </UiMessagesProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
