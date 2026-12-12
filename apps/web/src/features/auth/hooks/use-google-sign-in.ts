import { useState } from 'react';

import { authClient } from '#/shared/lib/auth/auth-client';

export function useGoogleSignIn(
  next: string,
  onError: (message: string) => void
) {
  const [pending, setPending] = useState(false);

  async function signIn() {
    setPending(true);
    // Absolute URL: the api puts it in links and redirects as given.
    const { error } = await authClient.signIn.social({
      provider: 'google',
      callbackURL: `${window.location.origin}${next}`,
    });
    // On success the browser is already leaving for Google.
    if (error) {
      setPending(false);
      onError(error.message ?? 'Could not continue with Google.');
    }
  }

  return { pending, signIn };
}
