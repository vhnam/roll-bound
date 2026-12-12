import { useEffect } from 'react';

import { APP_NAME } from '#/shared/constants/app.constants';

/** The tab title of a screen named after its item; the page's metadata covers the rest. */
export function useDocumentTitle(title: string | null) {
  useEffect(() => {
    if (!title) return;
    const full = `${title} · ${APP_NAME}`;
    const apply = () => {
      if (document.title !== full) document.title = full;
    };
    apply();
    // Next.js can write the page's metadata title after this; put ours back.
    const observer = new MutationObserver(apply);
    observer.observe(document.head, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, [title]);
}
