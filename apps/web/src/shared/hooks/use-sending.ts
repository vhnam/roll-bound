import { useState } from 'react';
import { flushSync } from 'react-dom';

/** Whether a save is on its way, so the form can be locked until it's answered. */
export function useSending() {
  const [isSending, setIsSending] = useState(false);

  async function send<Result>(request: () => Promise<Result>) {
    setIsSending(true);
    try {
      return await request();
    } finally {
      // At once, so a field with a refusal can take focus right after.
      flushSync(() => setIsSending(false));
    }
  }

  return { isSending, send };
}
