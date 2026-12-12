import { useEffect } from 'react';

import { RESTORED_COOKIE } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

/** Says once that signing in restored an archived account. */
export function useRestoredNotice() {
  useEffect(() => {
    if (!document.cookie.includes(`${RESTORED_COOKIE}=`)) return;
    document.cookie = `${RESTORED_COOKIE}=; path=/; max-age=0`;
    toast.add({
      title: 'Welcome back. Your account is restored.',
      type: 'success',
    });
  }, []);
}
