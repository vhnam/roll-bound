'use client';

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

  return (
    <form onSubmit={onSubmit} onChange={onChange} noValidate>
      <FieldGroup>
        <UsernameField email={email} />
        {created && !done && (
          // The create form that had focus is gone.
          <Success takeFocus>
            Your password is created, and every other session is signed out.
          </Success>
        )}
        <InputField
          control={control}
          name="currentPassword"
          label="Current password"
          as={PasswordInput}
          placeholder="Your current password"
          autoComplete="current-password"
        />
        <InputField
          control={control}
          name="password"
          label="New password"
          as={PasswordInput}
          // The error says the same, so the hint makes way for it.
          description={errors.password ? undefined : 'At least 8 characters.'}
          placeholder="Create a new password"
          autoComplete="new-password"
        />
        <InputField
          control={control}
          name="confirmPassword"
          label="Confirm new password"
          as={PasswordInput}
          placeholder="Repeat the new password"
          autoComplete="new-password"
        />
        <FieldError errors={[errors.root]} />
        {done && (
          <Success>
            Your password is changed, and every other session is signed out.
          </Success>
        )}
        <SubmitButton
          className="self-start"
          label="Change password"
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

  return (
    <form onSubmit={onSubmit} onChange={onChange} noValidate>
      <FieldGroup>
        <UsernameField email={email} />
        <p className="text-muted-foreground">
          You sign in with Google. Create a password to sign in with your email
          too.
        </p>
        <InputField
          control={control}
          name="password"
          label="New password"
          as={PasswordInput}
          // The error says the same, so the hint makes way for it.
          description={errors.password ? undefined : 'At least 8 characters.'}
          placeholder="Create a password"
          autoComplete="new-password"
        />
        <InputField
          control={control}
          name="confirmPassword"
          label="Confirm new password"
          as={PasswordInput}
          placeholder="Repeat the password"
          autoComplete="new-password"
        />
        <FieldError errors={[errors.root]} />
        <SubmitButton
          className="self-start"
          label="Create password"
          isSaving={isSubmitting}
        />
      </FieldGroup>
    </form>
  );
}

export function PasswordSection({ email }: { email: string }) {
  const hasPassword = useHasPassword();
  // Kept here: the create form is gone by the time Change can confirm it.
  const [created, setCreated] = useState(false);

  if (hasPassword.isPending) return <ListSkeleton label="Loading password" />;
  if (hasPassword.isError) {
    return (
      <ListLoadError
        message="Couldn't load your sign-in methods."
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
