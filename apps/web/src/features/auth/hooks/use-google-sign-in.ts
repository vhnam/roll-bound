import { useState } from 'react';
import { authClient } from '@/shared/lib/auth-client';

export function useGoogleSignIn(onError: (message: string) => void) {
  const [pending, setPending] = useState(false);

  async function signIn() {
    setPending(true);
    // Absolute URL: a relative one would resolve against the api origin.
    const { error } = await authClient.signIn.social({
      provider: 'google',
      callbackURL: `${window.location.origin}/`,
    });
    // On success the browser is already leaving for Google.
    if (error) {
      setPending(false);
      onError(error.message ?? 'Could not continue with Google.');
    }
  }

  return { pending, signIn };
}
