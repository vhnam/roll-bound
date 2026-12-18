import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { apiRequest } from '#/shared/lib/api-client';
import { authClient } from '#/shared/lib/auth/auth-client';
import { leaveSession } from '#/shared/lib/auth/leave-session';

export type CloseAction = 'archive' | 'delete';

type Failure = {
  field: 'deletePassword' | 'root';
  message: string;
  /** The sign-in is too old to delete without a password. */
  stale?: boolean;
};

/** Archive or delete the signed-in account, then leave for the sign-in page. */
export function useCloseAccount() {
  const translate = useTranslations('account.close');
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
          ? await archive(translate)
          : await remove(translate, deletePassword, needsPassword);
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
      const notice = action === 'archive' ? 'archived' : 'deleted';
      leaveSession(`/auth/sign-in?notice=${notice}`);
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

type Translate = ReturnType<typeof useTranslations<'account.close'>>;

async function archive(translate: Translate): Promise<Failure | undefined> {
  try {
    await apiRequest('/api/account/archive', { method: 'POST' });
  } catch {
    return { field: 'root', message: translate('archiveFailed') };
  }
}

async function remove(
  translate: Translate,
  password: string,
  needsPassword: boolean
): Promise<Failure | undefined> {
  const wrongField = (message: string): Failure => ({
    field: 'deletePassword',
    message,
  });
  if (needsPassword && !password) return wrongField(translate('enterPassword'));

  const { error } = await authClient.deleteUser({
    password: needsPassword ? password : undefined,
  });
  if (!error) return;
  if (error.code === 'INVALID_PASSWORD') {
    return wrongField(translate('wrongPassword'));
  }
  // Without a password, only a recent sign-in may delete.
  const stale =
    error.code === 'SESSION_EXPIRED' || error.code === 'SESSION_NOT_FRESH';
  return {
    field: 'root',
    stale,
    message: stale ? translate('signInAgain') : translate('deleteFailed'),
  };
}
