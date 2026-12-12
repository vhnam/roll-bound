import { useEffect, useRef } from 'react';

import { Alert, AlertDescription } from '@roll-bound/ui/components/alert';
import { Button } from '@roll-bound/ui/components/button';

import type { GearEditSave } from '#/features/gear/common/hooks/use-gear-edit-save';

/** Above the form: the item changed or went away on another device (spec: AC25). */
export function SaveConflictNotice({ edit }: { edit: GearEditSave }) {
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
                Couldn't load the latest version. Check your connection, then
                choose again.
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
                Use latest version
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={conflict.isLoading}
                onClick={keepMine}
              >
                Keep my changes
              </Button>
            </div>
          </>
        )}
      </AlertDescription>
    </Alert>
  );
}
