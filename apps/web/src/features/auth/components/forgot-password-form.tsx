'use client';

import Link from 'next/link';

import { Button } from '@roll-bound/ui/components/button';
import { FieldError, FieldGroup } from '@roll-bound/ui/components/field';

import { useForgotPasswordForm } from '#/features/auth/hooks/use-forgot-password-form';

import { InputField } from '#/shared/components/form/input-field';

export function ForgotPasswordForm() {
  const { control, errors, isSubmitting, onSubmit, sent, onChange, email } =
    useForgotPasswordForm();

  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-2xl font-semibold">Forgot password</h1>
        <p className="text-sm text-muted-foreground">
          We will email you a link to reset it.
        </p>
      </header>
      <div>
        <form onSubmit={onSubmit} onChange={onChange} noValidate>
          <FieldGroup>
            {sent ? (
              <p
                role="status"
                tabIndex={-1}
                // Focus the message that replaced the form, so it is read out.
                ref={(node) => node?.focus()}
                className="text-sm outline-none"
              >
                If an account exists for {email}, we sent a link to reset the
                password. The link works for one hour.
              </p>
            ) : (
              <>
                <InputField
                  control={control}
                  name="email"
                  label="Email"
                  autoFocus
                  placeholder="you@example.com"
                  type="email"
                  autoComplete="email"
                />
                <FieldError errors={[errors.root]} />
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Sending…' : 'Send reset link'}
                </Button>
              </>
            )}
          </FieldGroup>
        </form>
      </div>
      <footer className="border-t pt-6 text-center">
        <p className="text-sm text-muted-foreground">
          <Link href="/auth/sign-in" className="underline">
            Back to sign in
          </Link>
        </p>
      </footer>
    </div>
  );
}
