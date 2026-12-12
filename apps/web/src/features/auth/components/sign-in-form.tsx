'use client';

import Link from 'next/link';

import { Button } from '@roll-bound/ui/components/button';
import {
  FieldError,
  FieldGroup,
  FieldSeparator,
} from '@roll-bound/ui/components/field';

import { useSignInForm } from '#/features/auth/hooks/use-sign-in-form';

import { InputField } from '#/shared/components/form/input-field';
import { PasswordInput } from '#/shared/components/form/password-input';
import { withNext } from '#/shared/lib/auth/next-path';

import { GoogleSignInButton } from './google-sign-in-button';

// What the page says after the account was closed, by its `notice` parameter.
const CLOSED_NOTICES: Record<string, string> = {
  archived: 'Your account is archived. Sign in to restore it.',
  deleted: 'Your account is deleted.',
};

export function SignInForm({
  next,
  notice,
}: {
  next: string;
  notice?: string | string[];
}) {
  const closed = typeof notice === 'string' && CLOSED_NOTICES[notice];
  const { control, errors, isSubmitting, onSubmit, onError, onChange } =
    useSignInForm(next);

  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-2xl font-semibold">Sign in</h1>
        <p className="text-sm text-muted-foreground">
          Welcome back. Sign in to your film log.
        </p>
      </header>
      {closed && (
        <p role="status" className="border bg-muted/50 px-3 py-2 text-sm">
          {closed}
        </p>
      )}
      <div>
        <form onSubmit={onSubmit} onChange={onChange} noValidate>
          <FieldGroup>
            <InputField
              control={control}
              name="email"
              label="Email"
              autoFocus
              placeholder="you@example.com"
              type="email"
              autoComplete="email"
            />
            <InputField
              control={control}
              name="password"
              label="Password"
              as={PasswordInput}
              labelAside={
                <Link
                  href="/auth/forgot-password"
                  className="text-sm text-muted-foreground underline"
                >
                  Forgot password?
                </Link>
              }
              placeholder="Your password"
              autoComplete="current-password"
            />
            <FieldError errors={[errors.root]} />
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </Button>
            <FieldSeparator>Or</FieldSeparator>
            <GoogleSignInButton next={next} onError={onError} />
          </FieldGroup>
        </form>
      </div>
      <footer className="border-t pt-6 text-center">
        <p className="text-sm text-muted-foreground">
          No account?{' '}
          <Link href={withNext('/auth/sign-up', next)} className="underline">
            Sign up
          </Link>
        </p>
      </footer>
    </div>
  );
}
