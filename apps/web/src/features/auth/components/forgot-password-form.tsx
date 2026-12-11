'use client';

import Link from 'next/link';

import { Button } from '@roll-bound/ui/components/button';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@roll-bound/ui/components/field';
import { Input } from '@roll-bound/ui/components/input';

import { useForgotPasswordForm } from '#/features/auth/hooks/use-forgot-password-form';

export function ForgotPasswordForm() {
  const { register, errors, isSubmitting, onSubmit, sent, onChange, email } =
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
