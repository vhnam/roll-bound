'use client';

import Link from 'next/link';

import { Button } from '@roll-bound/ui/components/button';
import { FieldError, FieldGroup } from '@roll-bound/ui/components/field';

import { useResetPasswordForm } from '#/features/auth/hooks/use-reset-password-form';

import { InputField } from '#/shared/components/form/input-field';
/** `token` is missing when the api redirected here with `?error=INVALID_TOKEN`. */
import { PasswordInput } from '#/shared/components/form/password-input';

export function ResetPasswordForm({ token }: { token?: string }) {
  const { control, errors, isSubmitting, onSubmit, done, onChange } =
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
                <Link href="/auth/sign-in" className="underline">
                  Sign in
                </Link>
              </p>
            ) : (
              <>
                <InputField
                  control={control}
                  name="password"
                  label="New password"
                  as={PasswordInput}
                  description={
                    errors.password ? undefined : 'At least 8 characters.'
                  }
                  autoFocus
                  placeholder="Create a new password"
                  autoComplete="new-password"
                />
                <InputField
                  control={control}
                  name="confirmPassword"
                  label="Confirm password"
                  as={PasswordInput}
                  placeholder="Repeat the password"
                  autoComplete="new-password"
                />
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
