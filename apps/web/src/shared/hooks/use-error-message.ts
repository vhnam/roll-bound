import { useTranslations } from 'next-intl';

import { useMessageByKey } from '#/shared/hooks/use-message-by-key';
import { LostResponseError } from '#/shared/lib/api-client';

/**
 * The text for a failed api or auth call, chosen by its error code (the `errors` messages),
 * never from the server's English message. An unknown code reads as a generic failure.
 */
export function useErrorMessage() {
  const translate = useTranslations('errors');
  const byKey = useMessageByKey();
  return (error: unknown) => {
    // Better Auth errors are plain objects with a `code`, so ApiError's guards don't fit.
    const code =
      error instanceof LostResponseError
        ? 'LOST'
        : typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            typeof error.code === 'string'
          ? error.code
          : undefined;
    const key = `errors.${code}`;
    return code && byKey.has(key) ? byKey(key) : translate('unknown');
  };
}
