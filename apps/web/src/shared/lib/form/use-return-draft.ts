import { useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { isResuming, takeReturnDraft } from '#/shared/lib/form/return-draft';
import { useAccountId } from '#/shared/providers/account-provider';

/** Puts the saved draft of `form` back, when this screen is returned to. */
export function useReturnDraft<Draft>(
  form: string,
  restore: (draft: Draft, params: URLSearchParams) => void,
  onError?: () => void
) {
  const params = useSearchParams();
  const accountId = useAccountId();
  const restored = useRef(false);
  // On arrival only: saving a draft rewrites this screen's own URL as it leaves.
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    if (!isResuming(params)) return;
    try {
      const draft = takeReturnDraft<Draft>(accountId, form);
      if (draft) restore(draft, params);
    } catch {
      onError?.();
    }
    // Once per visit, guarded by the ref.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
