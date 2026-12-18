import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';

import { Alert, AlertDescription } from '@roll-bound/ui/components/alert';
import { Button } from '@roll-bound/ui/components/button';

import { SignInLink } from '#/shared/components/auth/sign-in-link';
import type { EditSave } from '#/shared/hooks/use-edit-save';

/** Above the form: the item changed or went away on another device (spec: AC25). */
export function SaveConflictNotice({ edit }: { edit: EditSave }) {
  const translate = useTranslations('form.conflict');
  const { conflict, notice, takeLatest, keepMine } = edit;
  const ref = useRef<HTMLDivElement>(null);
  const kind = conflict?.kind;

  useEffect(() => {
    if (kind) ref.current?.focus();
  }, [kind]);

  if (!conflict) return null;

  return (
    <Alert ref={ref} tabIndex={-1} className="mb-4 scroll-mt-28">
      <AlertDescription>
        <p>{notice}</p>
        {conflict.kind === 'changed' && (
          <>
            {conflict.hasLoadFailed && (
              <p className="text-destructive">
                {translate('loadFailed')}{' '}
                {conflict.needsSignIn
                  ? translate('sessionEnded')
                  : translate('checkConnection')}
                {conflict.needsSignIn && <SignInLink />}
              </p>
            )}
            <div className="mt-2 flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={conflict.isLoading}
                onClick={takeLatest}
              >
                {translate('useLatest')}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={conflict.isLoading}
                onClick={keepMine}
              >
                {translate('keepMine')}
              </Button>
            </div>
          </>
        )}
      </AlertDescription>
    </Alert>
  );
}
