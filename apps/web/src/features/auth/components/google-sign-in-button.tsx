'use client';

import { IconBrandGoogle } from '@tabler/icons-react';

import { useGoogleSignIn } from '@/features/auth/hooks/use-google-sign-in';
import { Button } from '@roll-bound/ui/components/button';

export function GoogleSignInButton({
  onError,
}: {
  onError: (message: string) => void;
}) {
  const { pending, signIn } = useGoogleSignIn(onError);

  return (
    <Button type="button" variant="outline" disabled={pending} onClick={signIn}>
      <IconBrandGoogle />
      Continue with Google
    </Button>
  );
}
