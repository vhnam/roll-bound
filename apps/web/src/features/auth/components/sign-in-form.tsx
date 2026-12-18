'use client';

import { useTranslations } from 'next-intl';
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

// The `notice` parameters that say the account was closed; the text is `auth.signIn.notice.<name>`.
const CLOSED_NOTICES = ['archived', 'deleted'] as const;

export function SignInForm({
  next,
  notice,
}: {
  next: string;
  notice?: string | string[];
}) {
  const translate = useTranslations('auth.signIn');
  const closed = CLOSED_NOTICES.find((name) => name === notice);
  const { control, errors, isSubmitting, onSubmit, onError, onChange } =
    useSignInForm(next);

  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-2xl font-semibold">
          {translate('title')}
        </h1>
        <p className="text-sm text-muted-foreground">{translate('subtitle')}</p>
      </header>
      {closed && (
        <p role="status" className="border bg-muted/50 px-3 py-2 text-sm">
          {translate(`notice.${closed}`)}
        </p>
      )}
      <div>
        <form onSubmit={onSubmit} onChange={onChange} noValidate>
          <FieldGroup>
            <InputField
              control={control}
              name="email"
              label={translate('email')}
              autoFocus
              placeholder="you@example.com"
              type="email"
              autoComplete="email"
            />
            <InputField
              control={control}
              name="password"
              label={translate('password')}
              as={PasswordInput}
              labelAside={
                <Link
                  href="/auth/forgot-password"
                  className="text-sm text-muted-foreground underline"
                >
                  {translate('forgot')}
                </Link>
              }
              placeholder={translate('passwordPlaceholder')}
              autoComplete="current-password"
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
          {translate('noAccount')}{' '}
          <Link href={withNext('/auth/sign-up', next)} className="underline">
            {translate('signUp')}
          </Link>
        </p>
      </footer>
    </div>
  );
}
