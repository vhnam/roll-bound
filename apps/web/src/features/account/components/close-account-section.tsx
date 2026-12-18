'use client';

import { useTranslations } from 'next-intl';

import type { Role } from '@roll-bound/contracts';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@roll-bound/ui/components/alert-dialog';
import { Button } from '@roll-bound/ui/components/button';
import { FieldError } from '@roll-bound/ui/components/field';
import { Separator } from '@roll-bound/ui/components/separator';

import { useCloseAccount } from '#/features/account/hooks/use-close-account';
import { useHasPassword } from '#/features/account/hooks/use-has-password';

import { InputField } from '#/shared/components/form/input-field';
import { PasswordInput } from '#/shared/components/form/password-input';
import { SubmitButton } from '#/shared/components/form/submit-button';
import { ListLoadError } from '#/shared/components/list/list-load-error';
import { ListSkeleton } from '#/shared/components/list/list-skeleton';
import { useSignOut } from '#/shared/hooks/use-sign-out';

export function CloseAccountSection({ role }: { role: Role }) {
  const translate = useTranslations('account.close');
  const common = useTranslations('common');
  const account = useCloseAccount();
  const session = useSignOut();
  const hasPassword = useHasPassword();
  const isDelete = account.action === 'delete';
  const needsPassword = isDelete && hasPassword.data === true;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <p>{translate('archiveHint')}</p>
        <Button variant="outline" onClick={() => account.open('archive')}>
          {translate('archive')}
        </Button>
      </div>
      <Separator />
      {role === 'admin' ? (
        // The api refuses it too: only the operator removes the admin role.
        <p className="text-muted-foreground">{translate('adminBlocked')}</p>
      ) : (
        <div className="flex items-center justify-between gap-4">
          <p>{translate('deleteHint')}</p>
          <Button variant="destructive" onClick={() => account.open('delete')}>
            {translate('delete')}
          </Button>
        </div>
      )}

      <AlertDialog
        open={account.action !== undefined}
        onOpenChange={(open) => {
          if (!open && !account.pending) account.close();
        }}
      >
        <AlertDialogContent>
          <form
            className="contents"
            onSubmit={account.confirm(needsPassword)}
            noValidate
          >
            <AlertDialogHeader>
              <AlertDialogTitle>
                {isDelete
                  ? translate('deleteTitle')
                  : translate('archiveTitle')}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {isDelete
                  ? translate('deleteDescription')
                  : translate('archiveDescription')}
              </AlertDialogDescription>
            </AlertDialogHeader>
            {/* The sign-in methods decide whether to ask for the password. */}
            {isDelete && hasPassword.isPending && (
              <ListSkeleton label={translate('loadingMethods')} />
            )}
            {isDelete && hasPassword.isError && (
              <ListLoadError
                message={translate('loadError')}
                isRetrying={hasPassword.isRefetching}
                onRetry={() => void hasPassword.refetch()}
              />
            )}
            {needsPassword && (
              <InputField
                control={account.control}
                name="deletePassword"
                label={translate('password')}
                as={PasswordInput}
                placeholder={translate('passwordPlaceholder')}
                autoComplete="current-password"
              />
            )}
            <FieldError>{account.error}</FieldError>
            {account.isStale && (
              <Button
                type="button"
                variant="outline"
                className="self-start"
                disabled={session.pending}
                onClick={session.signOut}
              >
                {session.pending ? common('signingOut') : common('signOut')}
              </Button>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={account.pending}>
                {common('cancel')}
              </AlertDialogCancel>
              <SubmitButton
                variant={isDelete ? 'destructive' : 'default'}
                label={isDelete ? translate('delete') : translate('archive')}
                savingLabel={
                  isDelete ? translate('deleting') : translate('archiving')
                }
                isSaving={account.pending}
                disabled={isDelete && !hasPassword.isSuccess}
              />
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
