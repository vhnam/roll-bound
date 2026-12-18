'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { Button } from '@roll-bound/ui/components/button';
import {
  FieldError,
  FieldGroup,
  FieldSeparator,
} from '@roll-bound/ui/components/field';

import { useSignUpForm } from '#/features/auth/hooks/use-sign-up-form';

import { InputField } from '#/shared/components/form/input-field';
import { PasswordInput } from '#/shared/components/form/password-input';
import { withNext } from '#/shared/lib/auth/next-path';

import { GoogleSignInButton } from './google-sign-in-button';

export function SignUpForm({ next }: { next: string }) {
  const translate = useTranslations('auth.signUp');
  const { control, errors, isSubmitting, onSubmit, onError, onChange } =
    useSignUpForm(next);

  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-2xl font-semibold">
          {translate('title')}
        </h1>
        <p className="text-sm text-muted-foreground">{translate('subtitle')}</p>
      </header>
      <div>
        <form onSubmit={onSubmit} onChange={onChange} noValidate>
          <FieldGroup>
            <InputField
              control={control}
              name="name"
              label={translate('name')}
              autoFocus
              placeholder="Vivian Maier"
              autoComplete="name"
            />
            <InputField
              control={control}
              name="email"
              label={translate('email')}
              placeholder="you@example.com"
              type="email"
              autoComplete="email"
            />
            <InputField
              control={control}
              name="password"
              label={translate('password')}
              as={PasswordInput}
              description={
                errors.password ? undefined : translate('passwordHint')
              }
              placeholder={translate('passwordPlaceholder')}
              autoComplete="new-password"
            />
            <InputField
              control={control}
              name="confirmPassword"
              label={translate('confirmPassword')}
              as={PasswordInput}
              placeholder={translate('confirmPlaceholder')}
              autoComplete="new-password"
            />
            <FieldError errors={[errors.root]} />
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? translate('submitting') : translate('submit')}
            </Button>
            <FieldSeparator>{translate('or')}</FieldSeparator>
            <GoogleSignInButton next={next} onError={onError} />
          </FieldGroup>
        </form>
      </div>
      <footer className="border-t pt-6 text-center">
        <p className="text-sm text-muted-foreground">
          {translate('haveAccount')}{' '}
          <Link href={withNext('/auth/sign-in', next)} className="underline">
            {translate('signIn')}
          </Link>
        </p>
      </footer>
    </div>
  );
}
