'use client';

import { IconBrandGoogle } from '@tabler/icons-react';

import { useGoogleSignIn } from '@/features/auth/hooks/use-google-sign-in';
import { Button } from '@roll-bound/ui/components/button';

export function GoogleSignInButton({
  next,
  onError,
}: {
  next: string;
  onError: (message: string) => void;
}) {
  const { pending, signIn } = useGoogleSignIn(next, onError);

  return (
    <Button type="button" variant="outline" disabled={pending} onClick={signIn}>
      <IconBrandGoogle />
      {pending ? 'Redirecting to Google…' : 'Continue with Google'}
    </Button>
  );
}
