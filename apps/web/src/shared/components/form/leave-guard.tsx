'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@roll-bound/ui/components/alert-dialog';
import { Button } from '@roll-bound/ui/components/button';

/** The app path an ordinary click on `event`'s link would open, or null to let it through. */
function guardedPath(event: MouseEvent) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return null;
  }
  const link = (event.target as Element | null)?.closest?.('a[href]');
  if (!(link instanceof HTMLAnchorElement)) return null;
  if (
    (link.target && link.target !== '_self') ||
    link.hasAttribute('download')
  ) {
    return null;
  }
  const url = new URL(link.href);
  // Other sites unload the page: the browser's own prompt covers them.
  if (url.origin !== window.location.origin) return null;
  const path = url.pathname + url.search;
  if (path === window.location.pathname + window.location.search) return null;
  return path + url.hash;
}

/**
 * While `when` is true, asks before the page is left: the browser's prompt for a
 * reload, a close or another site, and a dialog for a link inside the app.
 */
export function LeaveGuard({
  when,
  isUnconfirmed = false,
}: {
  when: boolean;
  /** A sent save with no answer yet. */
  isUnconfirmed?: boolean;
}) {
  const translate = useTranslations('form.leave');
  const router = useRouter();
  // What to do on Leave; null while nothing is being asked.
  const [leave, setLeave] = useState<(() => void) | null>(null);
  // Set while Leave goes back, so the guard lets that one through.
  const isLeaving = useRef(false);

  useEffect(() => {
    if (!when) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    // Capture on the document runs before React's own listeners, so the link's
    // navigation never starts.
    const onClick = (event: MouseEvent) => {
      const path = guardedPath(event);
      if (path === null) return;
      event.preventDefault();
      event.stopPropagation();
      setLeave(() => () => router.push(path));
    };

    // Back and Forward inside the app. An older browser has no Navigation API.
    // shortcut: the browser lets a second Back without a click through.
    const navigation = window.navigation as Navigation | undefined;
    const onNavigate = (event: NavigateEvent) => {
      if (
        event.navigationType !== 'traverse' ||
        !event.cancelable ||
        isLeaving.current
      ) {
        return;
      }
      event.preventDefault();
      const { key } = event.destination;
      setLeave(() => () => {
        isLeaving.current = true;
        navigation?.traverseTo(key);
      });
    };

    navigation?.addEventListener('navigate', onNavigate);
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onClick, true);
    return () => {
      navigation?.removeEventListener('navigate', onNavigate);
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, [when, router]);

  return (
    <AlertDialog
      open={leave !== null}
      onOpenChange={(open) => {
        if (!open) setLeave(null);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{translate('title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {translate('description')}
            {isUnconfirmed && ` ${translate('unconfirmed')}`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{translate('stay')}</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              leave?.();
              setLeave(null);
            }}
          >
            {translate('leave')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
