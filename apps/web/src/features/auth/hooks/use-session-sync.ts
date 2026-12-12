import { useEffect } from 'react';

import { authClient } from '#/shared/lib/auth/auth-client';
import { isLeavingSession } from '#/shared/lib/auth/leave-session';

/**
 * Reloads the page when the session no longer belongs to `userId`: signed out,
 * revoked or expired, or another account signed in from another tab. useSession
 * checks again on tab focus and when another tab signs in or out, and renews
 * the session cookie through the auth proxy.
 */
export function useSessionSync(userId: string) {
  const { data, isPending, error } = authClient.useSession();

  useEffect(() => {
    // A failed check (offline, api down) is not a sign-out: keep the page.
    if (isPending || error) return;
    // This tab is already leaving: a reload would override where it is going.
    if (isLeavingSession()) return;
    // The server renders the page again: the sign-in redirect, or the other account.
    if (data?.user.id !== userId) window.location.reload();
  }, [data, isPending, error, userId]);
}
