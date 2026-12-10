'use client';

import Link from 'next/link';

import { useRegisterForm } from '@/features/auth/hooks/use-register-form';
import { withNext } from '@/shared/lib/next-path';
import { Button } from '@roll-bound/ui/components/button';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from '@roll-bound/ui/components/field';
import { Input } from '@roll-bound/ui/components/input';

import { GoogleSignInButton } from './google-sign-in-button';
import { PasswordInput } from './password-input';

export function RegisterForm({ next }: { next: string }) {
  const { register, errors, isSubmitting, onSubmit, onError, onChange } =
    useRegisterForm(next);

  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-2xl font-semibold">Register</h1>
        <p className="text-sm text-muted-foreground">
          Start logging your rolls and lab runs.
        </p>
      </header>
      <div>
        <form onSubmit={onSubmit} onChange={onChange} noValidate>
          <FieldGroup>
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <Input
                id="name"
                autoFocus
                placeholder="Vivian Maier"
                autoComplete="name"
                aria-invalid={!!errors.name}
                {...register('name')}
              />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field data-invalid={!!errors.email}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                placeholder="you@example.com"
                type="email"
                autoComplete="email"
                aria-invalid={!!errors.email}
                {...register('email')}
              />
              <FieldError errors={[errors.email]} />
            </Field>
            <Field data-invalid={!!errors.password}>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <PasswordInput
                id="password"
                placeholder="Create a password"
                autoComplete="new-password"
                aria-invalid={!!errors.password}
                {...register('password')}
              />
              <FieldDescription>At least 8 characters.</FieldDescription>
              <FieldError errors={[errors.password]} />
            </Field>
            <Field data-invalid={!!errors.confirmPassword}>
              <FieldLabel htmlFor="confirmPassword">
                Confirm password
              </FieldLabel>
              <PasswordInput
                id="confirmPassword"
                placeholder="Repeat the password"
                autoComplete="new-password"
                aria-invalid={!!errors.confirmPassword}
                {...register('confirmPassword')}
              />
              <FieldError errors={[errors.confirmPassword]} />
            </Field>
            <FieldError errors={[errors.root]} />
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Registering…' : 'Register'}
            </Button>
            <FieldSeparator>Or</FieldSeparator>
            <GoogleSignInButton next={next} onError={onError} />
          </FieldGroup>
        </form>
      </div>
      <footer className="border-t pt-6 text-center">
        <p className="text-sm text-muted-foreground">
          Have an account?{' '}
          <Link href={withNext('/auth/login', next)} className="underline">
            Log in
          </Link>
        </p>
      </footer>
    </div>
  );
}
