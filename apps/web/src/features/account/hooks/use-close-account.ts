import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { apiRequest } from '#/shared/lib/api-client';
import { authClient } from '#/shared/lib/auth/auth-client';

export type CloseAction = 'archive' | 'delete';

type Failure = {
  field: 'deletePassword' | 'root';
  message: string;
  /** The sign-in is too old to delete without a password. */
  stale?: boolean;
};

/** Archive or delete the signed-in account, then leave for the sign-in page. */
export function useCloseAccount() {
  const [action, setAction] = useState<CloseAction>();
  const {
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm({ defaultValues: { deletePassword: '' } });

  const open = (next: CloseAction) => {
    reset();
    setAction(next);
  };

  const confirm = (needsPassword: boolean) =>
    handleSubmit(async ({ deletePassword }) => {
      const failure =
        action === 'archive'
          ? await archive()
          : await remove(deletePassword, needsPassword);
      if (failure) {
        setError(
          failure.field,
          {
            message: failure.message,
            type: failure.stale ? 'stale' : 'custom',
          },
          { shouldFocus: true }
        );
        return;
      }
      // A full page load: it drops every in-memory cache of the account.
      const notice = action === 'archive' ? 'archived' : 'deleted';
      window.location.assign(`/auth/sign-in?notice=${notice}`);
    });

  return {
    action,
    control,
    error: errors.root?.message,
    isStale: errors.root?.type === 'stale',
    // Stays pending after success, while the sign-in page loads.
    pending: isSubmitting || isSubmitSuccessful,
    open,
    close: () => setAction(undefined),
    confirm,
  };
}

async function archive(): Promise<Failure | undefined> {
  try {
    await apiRequest('/api/account/archive', { method: 'POST' });
  } catch {
    return {
      field: 'root',
      message: 'Could not archive the account. Try again.',
    };
  }
}

async function remove(
  password: string,
  needsPassword: boolean
): Promise<Failure | undefined> {
  const wrongField = (message: string): Failure => ({
    field: 'deletePassword',
    message,
  });
  if (needsPassword && !password) return wrongField('Enter your password.');

  const { error } = await authClient.deleteUser({
    password: needsPassword ? password : undefined,
  });
  if (!error) return;
  if (error.code === 'INVALID_PASSWORD') {
    return wrongField('Your password is wrong.');
  }
  // Without a password, only a recent sign-in may delete.
  const stale =
    error.code === 'SESSION_EXPIRED' || error.code === 'SESSION_NOT_FRESH';
  return {
    field: 'root',
    stale,
    message: stale
      ? 'Sign out, sign in again, then delete the account.'
      : (error.message ?? 'Could not delete the account.'),
  };
}
