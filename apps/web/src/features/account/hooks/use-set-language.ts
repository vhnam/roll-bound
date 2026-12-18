import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { Language } from '@roll-bound/contracts';

import { LANGUAGE_COOKIE } from '#/shared/constants/language.constants';
import { apiRequest } from '#/shared/lib/api-client';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Saves the account's language, remembers it for this browser, and renders the page again in it. */
export function useSetLanguage() {
  const router = useRouter();
  const translate = useTranslations('account.language');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function setLanguage(language: Language) {
    setPending(true);
    setError(undefined);
    try {
      await apiRequest('/api/account/language', {
        method: 'PUT',
        body: { language },
      });
    } catch {
      setError(translate('saveFailed'));
      setPending(false);
      return;
    }
    // For the sign-in screens, which have no account yet.
    // oxlint-disable-next-line unicorn/no-document-cookie
    document.cookie = `${LANGUAGE_COOKIE}=${language}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;
    router.refresh();
    setPending(false);
  }

  return { pending, error, setLanguage };
}
