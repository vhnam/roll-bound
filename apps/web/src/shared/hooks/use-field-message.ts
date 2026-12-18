import { useTranslations } from 'next-intl';

/**
 * Translates the message of a form error. A schema message is the key of its
 * translation (`validation.passwordMin`); any other message (set by a hook) is
 * already text and passes through.
 */
export function useFieldMessage() {
  const translate = useTranslations();
  return (message?: string) =>
    message && translate.has(message as never)
      ? translate(message as never)
      : message;
}
