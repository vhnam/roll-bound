import { useState } from 'react';

import { authClient } from '#/shared/lib/auth/auth-client';

export function useSignOut() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function signOut() {
    setPending(true);
    const { error } = await authClient.signOut();
    if (error) {
      setPending(false);
      setError(error.message ?? 'Could not sign out.');
      return;
    }
    // A full page load, not router.push: it drops every in-memory cache of the previous user.
    window.location.assign('/auth/sign-in');
  }

  return { pending, error, signOut };
}
