import { useTranslations } from 'next-intl';

type ByKey = {
  has: (key: string) => boolean;
  (key: string, values?: Record<string, string>): string;
};

/**
 * `useTranslations()` for a key known only at run time (an error code, a form
 * message). next-intl types keys from English, so this is the one place that widens it.
 */
export function useMessageByKey() {
  return useTranslations() as unknown as ByKey;
}
