import { buttonVariants } from '@roll-bound/ui/components/button';

const SIGN_IN_PATH = '/auth/sign-in';

/** A new tab, so that this one keeps its draft. */
export const openSignIn = () =>
  void window.open(SIGN_IN_PATH, '_blank', 'noopener');

/** The same, as a list message's button. */
export const signInAction = { label: 'Sign in', onClick: openSignIn };

export function SignInLink() {
  return (
    <a
      href={SIGN_IN_PATH}
      target="_blank"
      rel="noreferrer"
      className={buttonVariants({ variant: 'link', size: 'sm' })}
    >
      Sign in
    </a>
  );
}
