import type { Language } from '@roll-bound/contracts';

import type messages from '#/i18n/messages/en.json';

// Typed keys: `t('account.title')` fails type-check when English has no such message.
declare module 'next-intl' {
  interface AppConfig {
    Locale: Language;
    Messages: typeof messages;
  }
}
