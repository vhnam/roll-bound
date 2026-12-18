import { useTranslations } from 'next-intl';

/**
 * Translates the message of a form error. A schema message is the key of its
 * translation (`validation.passwordMin`), with a value after a colon when the text
 * has one (`gear.validation.apertureTooWide:1.4`); any other message (set by a hook)
 * is already text and passes through.
 */
export function useFieldMessage() {
  const translate = useTranslations();
  return (message?: string) => {
    if (!message) return message;
    const [key, value] = message.split(':', 2);
    if (!translate.has(key as never)) return message;
    return translate(key as never, { value: value ?? '' } as never);
  };
}
