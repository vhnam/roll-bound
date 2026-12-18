import { getRequestConfig } from 'next-intl/server';
import { cookies, headers } from 'next/headers';

import { getSessionUser } from '#/server/auth/session';

import { LANGUAGE_COOKIE } from '#/shared/constants/language.constants';

import { resolveLanguage } from './resolve-language';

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
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});
