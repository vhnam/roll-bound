'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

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
export function LeaveGuard({ when }: { when: boolean }) {
  const router = useRouter();
  const [pendingPath, setPendingPath] = useState<string | null>(null);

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
      setPendingPath(path);
    };

    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, [when]);

  return (
    <AlertDialog
      open={pendingPath !== null}
      onOpenChange={(open) => {
        if (!open) setPendingPath(null);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
          <AlertDialogDescription>
            Your changes on this page will be lost.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Stay</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              if (pendingPath) router.push(pendingPath);
              setPendingPath(null);
            }}
          >
            Leave
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
