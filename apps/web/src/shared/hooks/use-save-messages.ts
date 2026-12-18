import { useTranslations } from 'next-intl';

import type { SaveMessage } from '#/shared/hooks/use-edit-save';
import { isSessionEnded } from '#/shared/lib/api-client';

/** The save messages that every full-screen form shares, translated. */
export function useSaveMessages() {
  const translate = useTranslations('saveMessages');
  return {
    sessionEnded: {
      text: translate('sessionEnded'),
      isError: true,
      needsSignIn: true,
    } satisfies SaveMessage,
    checkFields: {
      text: translate('checkFields'),
      isError: true,
    } satisfies SaveMessage,
    /** For a save without an answer. `error` is why it couldn't be checked. */
    unconfirmed(
      title: string,
      retry: 'saveAgain' | 'addAgain',
      error?: unknown
    ): SaveMessage {
      const needsSignIn = isSessionEnded(error);
      return {
        text: translate('unconfirmed', {
          title,
          next: needsSignIn ? translate('signInThenSave') : translate(retry),
        }),
        isError: true,
        needsSignIn,
      };
    },
  };
}
