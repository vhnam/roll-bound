'use client';

import { IconBrandGoogle } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';

import { Button } from '@roll-bound/ui/components/button';

import { useGoogleSignIn } from '#/features/auth/hooks/use-google-sign-in';

export function GoogleSignInButton({
  next,
  onError,
}: {
  next: string;
  onError: (message: string) => void;
}) {
  const translate = useTranslations('auth');
  const { pending, signIn } = useGoogleSignIn(next, onError);

  return (
    <Button type="button" variant="outline" disabled={pending} onClick={signIn}>
      <IconBrandGoogle />
      {pending ? translate('googleRedirecting') : translate('google')}
    </Button>
  );
}
