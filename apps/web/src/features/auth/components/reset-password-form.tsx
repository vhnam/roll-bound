'use client';

import Link from 'next/link';

import { useResetPasswordForm } from '@/features/auth/hooks/use-reset-password-form';
import { Button } from '@roll-bound/ui/components/button';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@roll-bound/ui/components/field';
import { Input } from '@roll-bound/ui/components/input';

/** `token` is missing when the api redirected here with `?error=INVALID_TOKEN`. */
export function ResetPasswordForm({ token }: { token?: string }) {
  const { register, errors, isSubmitting, onSubmit, done, onChange } =
    useResetPasswordForm(token);

  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-2xl font-semibold">Reset password</h1>
        <p className="text-sm text-muted-foreground">
          Choose a new password for your account.
        </p>
      </header>
      <div>
        <form onSubmit={onSubmit} onChange={onChange} noValidate>
          <FieldGroup>
            {!token ? (
              <p className="text-sm">
                This reset link is invalid or has expired.{' '}
                <Link href="/auth/forgot-password" className="underline">
                  Request a new link
                </Link>
              </p>
            ) : done ? (
              <p
                role="status"
                tabIndex={-1}
                ref={(node) => node?.focus()}
                className="text-sm outline-none"
              >
                Your password is changed, and every other session is signed out.{' '}
                <Link href="/auth/login" className="underline">
                  Log in
                </Link>
              </p>
            ) : (
              <>
                <Field data-invalid={!!errors.password}>
                  <FieldLabel htmlFor="password">New password</FieldLabel>
                  <Input
                    id="password"
                    autoFocus
                    placeholder="Create a new password"
                    type="password"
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
                  <Input
                    id="confirmPassword"
                    placeholder="Repeat the password"
                    type="password"
                    autoComplete="new-password"
                    aria-invalid={!!errors.confirmPassword}
                    {...register('confirmPassword')}
                  />
                  <FieldError errors={[errors.confirmPassword]} />
                </Field>
                <FieldError errors={[errors.root]} />
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving…' : 'Set new password'}
                </Button>
              </>
            )}
          </FieldGroup>
        </form>
      </div>
    </div>
  );
}
