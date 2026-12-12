'use client';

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
  const account = useCloseAccount();
  const session = useSignOut();
  const hasPassword = useHasPassword();
  const isDelete = account.action === 'delete';
  const needsPassword = isDelete && hasPassword.data === true;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <p>Sign out and keep your data.</p>
        <Button variant="outline" onClick={() => account.open('archive')}>
          Archive account
        </Button>
      </div>
      <Separator />
      {role === 'admin' ? (
        // The api refuses it too: only the operator removes the admin role.
        <p className="text-muted-foreground">
          Administrator accounts can’t be deleted. Remove the admin role from
          this account first.
        </p>
      ) : (
        <div className="flex items-center justify-between gap-4">
          <p>Permanently delete your account and everything in it.</p>
          <Button variant="destructive" onClick={() => account.open('delete')}>
            Delete account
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
                {isDelete ? 'Delete your account?' : 'Archive your account?'}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {isDelete
                  ? 'This permanently deletes your account and its data. It cannot be undone.'
                  : 'You are signed out on every device. Your data is kept, and signing in again restores the account.'}
              </AlertDialogDescription>
            </AlertDialogHeader>
            {/* The sign-in methods decide whether to ask for the password. */}
            {isDelete && hasPassword.isPending && (
              <ListSkeleton label="Loading your sign-in methods" />
            )}
            {isDelete && hasPassword.isError && (
              <ListLoadError
                message="Couldn't load your sign-in methods."
                isRetrying={hasPassword.isRefetching}
                onRetry={() => void hasPassword.refetch()}
              />
            )}
            {needsPassword && (
              <InputField
                control={account.control}
                name="deletePassword"
                label="Password"
                as={PasswordInput}
                placeholder="Your password"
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
                {session.pending ? 'Signing out…' : 'Sign out'}
              </Button>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={account.pending}>
                Cancel
              </AlertDialogCancel>
              <SubmitButton
                variant={isDelete ? 'destructive' : 'default'}
                label={isDelete ? 'Delete account' : 'Archive account'}
                savingLabel={isDelete ? 'Deleting…' : 'Archiving…'}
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
