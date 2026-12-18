'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { FieldError, FieldGroup } from '@roll-bound/ui/components/field';

import { useChangePasswordForm } from '#/features/account/hooks/use-change-password-form';
import { useCreatePasswordForm } from '#/features/account/hooks/use-create-password-form';
import { useHasPassword } from '#/features/account/hooks/use-has-password';

import { InputField } from '#/shared/components/form/input-field';
import { PasswordInput } from '#/shared/components/form/password-input';
import { SubmitButton } from '#/shared/components/form/submit-button';
import { ListLoadError } from '#/shared/components/list/list-load-error';
import { ListSkeleton } from '#/shared/components/list/list-skeleton';

// Stable, so it runs once when the message appears and never steals focus again.
const focusOnMount = (node: HTMLElement | null) => node?.focus();

function Success({
  takeFocus,
  children,
}: {
  takeFocus?: boolean;
  children: string;
}) {
  return (
    <p
      role="status"
      tabIndex={-1}
      ref={takeFocus ? focusOnMount : undefined}
      className="text-xs outline-none"
    >
      {children}
    </p>
  );
}

// Tells a password manager which account's password this form sets.
function UsernameField({ email }: { email: string }) {
  return (
    <input type="email" autoComplete="username" value={email} readOnly hidden />
  );
}

function ChangePasswordForm({
  email,
  created,
}: {
  email: string;
  created: boolean;
}) {
  const { control, errors, isSubmitting, onSubmit, onChange, done } =
    useChangePasswordForm();
  const translate = useTranslations('account.password');

  return (
    <form onSubmit={onSubmit} onChange={onChange} noValidate>
      <FieldGroup>
        <UsernameField email={email} />
        {created && !done && (
          // The create form that had focus is gone.
          <Success takeFocus>{translate('created')}</Success>
        )}
        <InputField
          control={control}
          name="currentPassword"
          label={translate('currentPassword')}
          as={PasswordInput}
          placeholder={translate('currentPlaceholder')}
          autoComplete="current-password"
        />
        <InputField
          control={control}
          name="password"
          label={translate('newPassword')}
          as={PasswordInput}
          // The error says the same, so the hint makes way for it.
          description={errors.password ? undefined : translate('hint')}
          placeholder={translate('newPlaceholder')}
          autoComplete="new-password"
        />
        <InputField
          control={control}
          name="confirmPassword"
          label={translate('confirm')}
          as={PasswordInput}
          placeholder={translate('repeatNew')}
          autoComplete="new-password"
        />
        <FieldError errors={[errors.root]} />
        {done && <Success>{translate('changed')}</Success>}
        <SubmitButton
          className="self-start"
          label={translate('change')}
          isSaving={isSubmitting}
        />
      </FieldGroup>
    </form>
  );
}

function CreatePasswordForm({
  email,
  onCreated,
}: {
  email: string;
  onCreated: () => void;
}) {
  const { control, errors, isSubmitting, onSubmit, onChange } =
    useCreatePasswordForm(onCreated);
  const translate = useTranslations('account.password');

  return (
    <form onSubmit={onSubmit} onChange={onChange} noValidate>
      <FieldGroup>
        <UsernameField email={email} />
        <p className="text-muted-foreground">{translate('googleOnly')}</p>
        <InputField
          control={control}
          name="password"
          label={translate('newPassword')}
          as={PasswordInput}
          // The error says the same, so the hint makes way for it.
          description={errors.password ? undefined : translate('hint')}
          placeholder={translate('createPlaceholder')}
          autoComplete="new-password"
        />
        <InputField
          control={control}
          name="confirmPassword"
          label={translate('confirm')}
          as={PasswordInput}
          placeholder={translate('repeat')}
          autoComplete="new-password"
        />
        <FieldError errors={[errors.root]} />
        <SubmitButton
          className="self-start"
          label={translate('create')}
          isSaving={isSubmitting}
        />
      </FieldGroup>
    </form>
  );
}

export function PasswordSection({ email }: { email: string }) {
  const translate = useTranslations('account.password');
  const hasPassword = useHasPassword();
  // Kept here: the create form is gone by the time Change can confirm it.
  const [created, setCreated] = useState(false);

  if (hasPassword.isPending)
    return <ListSkeleton label={translate('loading')} />;
  if (hasPassword.isError) {
    return (
      <ListLoadError
        message={translate('loadError')}
        isRetrying={hasPassword.isRefetching}
        onRetry={() => void hasPassword.refetch()}
      />
    );
  }
  return hasPassword.data ? (
    <ChangePasswordForm email={email} created={created} />
  ) : (
    <CreatePasswordForm email={email} onCreated={() => setCreated(true)} />
  );
}
