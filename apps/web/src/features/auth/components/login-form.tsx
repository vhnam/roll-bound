'use client';

import Link from 'next/link';

import { useLoginForm } from '@/features/auth/hooks/use-login-form';
import { withNext } from '@/shared/lib/next-path';
import { Button } from '@roll-bound/ui/components/button';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from '@roll-bound/ui/components/field';
import { Input } from '@roll-bound/ui/components/input';

import { GoogleSignInButton } from './google-sign-in-button';
import { PasswordInput } from './password-input';

export function LoginForm({ next }: { next: string }) {
  const { register, errors, isSubmitting, onSubmit, onError, onChange } =
    useLoginForm(next);

  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-2xl font-semibold">Log in</h1>
        <p className="text-sm text-muted-foreground">
          Welcome back. Log in to your film log.
        </p>
      </header>
      <div>
        <form onSubmit={onSubmit} onChange={onChange} noValidate>
          <FieldGroup>
            <Field data-invalid={!!errors.email}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                autoFocus
                placeholder="you@example.com"
                type="email"
                autoComplete="email"
                aria-invalid={!!errors.email}
                {...register('email')}
              />
              <FieldError errors={[errors.email]} />
            </Field>
            <Field data-invalid={!!errors.password}>
              <div className="flex items-center justify-between">
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Link
                  href="/auth/forgot-password"
                  className="text-sm text-muted-foreground underline"
                >
                  Forgot password?
                </Link>
              </div>
              <PasswordInput
                id="password"
                placeholder="Your password"
                autoComplete="current-password"
                aria-invalid={!!errors.password}
                {...register('password')}
              />
              <FieldError errors={[errors.password]} />
            </Field>
            <FieldError errors={[errors.root]} />
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Logging in…' : 'Log in'}
            </Button>
            <FieldSeparator>Or</FieldSeparator>
            <GoogleSignInButton next={next} onError={onError} />
          </FieldGroup>
        </form>
      </div>
      <footer className="border-t pt-6 text-center">
        <p className="text-sm text-muted-foreground">
          No account?{' '}
          <Link href={withNext('/auth/register', next)} className="underline">
            Register
          </Link>
        </p>
      </footer>
    </div>
  );
}
