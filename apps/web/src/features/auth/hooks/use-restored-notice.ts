import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

import { RESTORED_COOKIE } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

/** Says once that signing in restored an archived account. */
export function useRestoredNotice() {
  const translate = useTranslations('auth');
  useEffect(() => {
    if (!document.cookie.includes(`${RESTORED_COOKIE}=`)) return;
    document.cookie = `${RESTORED_COOKIE}=; path=/; max-age=0`;
    toast.add({
      title: translate('restored'),
      type: 'success',
    });
  }, [translate]);
}
