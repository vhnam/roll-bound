import { useState } from 'react';

import { useErrorMessage } from '#/shared/hooks/use-error-message';
import { authClient } from '#/shared/lib/auth/auth-client';
import { leaveSession } from '#/shared/lib/auth/leave-session';

export function useSignOut() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const errorMessage = useErrorMessage();

  async function signOut() {
    setPending(true);
    const { error } = await authClient.signOut();
    if (error) {
      setPending(false);
      setError(errorMessage(error));
      return;
    }
    // A full page load, not router.push.
    leaveSession('/auth/sign-in');
  }

  return { pending, error, signOut };
}
