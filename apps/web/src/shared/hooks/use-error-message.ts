import { useTranslations } from 'next-intl';

import { LostResponseError } from '#/shared/lib/api-client';

/**
 * The text for a failed api or auth call, chosen by its error code (the `errors` messages),
 * never from the server's English message. An unknown code reads as a generic failure.
 */
export function useErrorMessage() {
  const translate = useTranslations('errors');
  return (error: unknown) => {
    const code =
      error instanceof LostResponseError
        ? 'LOST'
        : typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            typeof error.code === 'string'
          ? error.code
          : undefined;
    return code && translate.has(code as never)
      ? translate(code as never)
      : translate('unknown');
  };
}
