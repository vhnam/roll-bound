'use client';

import Link from 'next/link';

import { useForgotPasswordForm } from '@/features/auth/hooks/use-forgot-password-form';
import { Button } from '@roll-bound/ui/components/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@roll-bound/ui/components/card';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@roll-bound/ui/components/field';
import { Input } from '@roll-bound/ui/components/input';

export function ForgotPasswordForm() {
  const { register, errors, isSubmitting, onSubmit, sent } =
    useForgotPasswordForm();

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>
          <h1 className="text-lg">Forgot password</h1>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} noValidate>
          <FieldGroup>
            {sent ? (
              <p className="text-sm">
                If an account exists for that email, we sent a link to reset the
                password. The link works for one hour.
              </p>
            ) : (
              <>
                <Field data-invalid={!!errors.email}>
                  <FieldLabel htmlFor="email">Email</FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    aria-invalid={!!errors.email}
                    {...register('email')}
                  />
                  <FieldDescription>
                    We will email you a link to reset your password.
                  </FieldDescription>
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
      </CardContent>
      <CardFooter>
        <p className="text-sm text-muted-foreground">
          <Link href="/auth/login" className="underline">
            Back to log in
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
