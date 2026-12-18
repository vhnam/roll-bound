import { useMessageByKey } from '#/shared/hooks/use-message-by-key';

/**
 * Translates the message of a form error. A schema message is the key of its
 * translation (`validation.passwordMin`), with a value after a colon when the text
 * has one (`gear.validation.apertureTooWide:1.4`); any other message (set by a hook)
 * is already text and passes through.
 */
export function useFieldMessage() {
  const byKey = useMessageByKey();
  return (message?: string) => {
    if (!message) return message;
    const colon = message.indexOf(':');
    const key = colon < 0 ? message : message.slice(0, colon);
    if (!byKey.has(key)) return message;
    return byKey(key, { value: colon < 0 ? '' : message.slice(colon + 1) });
  };
}
