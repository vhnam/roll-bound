'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { Button } from '@roll-bound/ui/components/button';
import { FieldError, FieldGroup } from '@roll-bound/ui/components/field';

import { useResetPasswordForm } from '#/features/auth/hooks/use-reset-password-form';

import { InputField } from '#/shared/components/form/input-field';
/** `token` is missing when the api redirected here with `?error=INVALID_TOKEN`. */
import { PasswordInput } from '#/shared/components/form/password-input';

export function ResetPasswordForm({ token }: { token?: string }) {
  const translate = useTranslations('auth.resetPassword');
  const { control, errors, isSubmitting, onSubmit, done, onChange } =
    useResetPasswordForm(token);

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
            {!token ? (
              <p className="text-sm">
                {translate('invalid')}{' '}
                <Link href="/auth/forgot-password" className="underline">
                  {translate('requestNew')}
                </Link>
              </p>
            ) : done ? (
              <p
                role="status"
                tabIndex={-1}
                ref={(node) => node?.focus()}
                className="text-sm outline-none"
              >
                {translate('done')}{' '}
                <Link href="/auth/sign-in" className="underline">
                  {translate('signIn')}
                </Link>
              </p>
            ) : (
              <>
                <InputField
                  control={control}
                  name="password"
                  label={translate('password')}
                  as={PasswordInput}
                  description={
                    errors.password ? undefined : translate('passwordHint')
                  }
                  autoFocus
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
                  {isSubmitting ? translate('saving') : translate('submit')}
                </Button>
              </>
            )}
          </FieldGroup>
        </form>
      </div>
    </div>
  );
}
