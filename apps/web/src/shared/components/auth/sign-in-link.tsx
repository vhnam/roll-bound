import { useTranslations } from 'next-intl';

import { buttonVariants } from '@roll-bound/ui/components/button';

const SIGN_IN_PATH = '/auth/sign-in';

/** A new tab, so that this one keeps its draft. */
export const openSignIn = () =>
  void window.open(SIGN_IN_PATH, '_blank', 'noopener');

/** "Sign in" as a list message's button. */
export function useSignInAction() {
  const translate = useTranslations('common');
  return { label: translate('signIn'), onClick: openSignIn };
}

export function SignInLink() {
  const translate = useTranslations('common');
  return (
    <a
      href={SIGN_IN_PATH}
      target="_blank"
      rel="noreferrer"
      className={buttonVariants({ variant: 'link', size: 'sm' })}
    >
      {translate('signIn')}
    </a>
  );
}
