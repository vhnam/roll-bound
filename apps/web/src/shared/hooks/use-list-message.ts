import { useCallback, useEffect, useRef } from 'react';

import { toast } from '@roll-bound/ui/components/toast';

export type ListMessage = {
  title: string;
  type?: 'success' | 'error' | 'info';
  action?: { label: string; onClick: () => void };
};

/**
 * A screen's messages, in the app's toast: one at a time, a new one replaces the
 * last. A message with an action or an error stays until it is dismissed,
 * replaced, or the screen is left.
 */
export function useListMessage() {
  const currentId = useRef<string | null>(null);

  const close = useCallback(() => {
    if (currentId.current) {
      // A closing toast remains during its exit animation; its action is already obsolete.
      toast.update(currentId.current, { actionProps: undefined });
      toast.close(currentId.current);
    }
    currentId.current = null;
  }, []);

  const show = useCallback(
    ({ title, type, action }: ListMessage) => {
      close();
      currentId.current = toast.add({
        title,
        type,
        timeout: action || type === 'error' ? 0 : undefined,
        actionProps: action && {
          children: action.label,
          onClick: action.onClick,
        },
      });
    },
    [close]
  );

  useEffect(() => close, [close]);

  return { show, close };
}

export type ListMessages = ReturnType<typeof useListMessage>;
