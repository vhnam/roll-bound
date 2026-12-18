import { getRequestConfig } from 'next-intl/server';
import { cookies, headers } from 'next/headers';

import {
  type Language,
  LANGUAGE_COOKIE,
  resolveLanguage,
} from '@roll-bound/contracts';

import { getSessionUser } from '#/server/auth/session';

// Literal paths, so the server-imports lint rule can see every target.
const loadMessages = {
  en: () => import('./messages/en.json'),
  vi: () => import('./messages/vi.json'),
} satisfies Record<Language, unknown>;

export default getRequestConfig(async () => {
  // An unreachable api must not break the page's text: fall back to the device.
  const user = await getSessionUser().catch(() => null);
  const locale = resolveLanguage({
    account: user?.language,
    cookie: (await cookies()).get(LANGUAGE_COOKIE)?.value,
    acceptLanguage: (await headers()).get('accept-language'),
  });
  return {
    locale,
    messages: (await loadMessages[locale]()).default,
  };
});
