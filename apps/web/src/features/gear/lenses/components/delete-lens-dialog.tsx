import { useEffect, useRef } from 'react';

import { gearTitle } from '@/features/gear/common';
import type { LensDeletion } from '@/features/gear/lenses/hooks/use-delete-lens';
import type { Lens } from '@/features/gear/lenses/queries';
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

type DeleteLensDialogProps = {
  deletion: LensDeletion;
  /** The way out when a lens can't be deleted. */
  onMarkNoLongerOwned: (lens: Lens) => void;
};

/** Delete confirmation for a lens, and its "can't be deleted" version. */
export function DeleteLensDialog({
  deletion,
  onMarkNoLongerOwned,
}: DeleteLensDialogProps) {
  const { target: lens, phase, isBlocked, notice } = deletion;
  const checkAgainRef = useRef<HTMLButtonElement>(null);
  const title = lens ? gearTitle(lens) : '';
  const isOwned = lens?.ownership === 'owned';
  const isUnsettled = phase === 'notConfirmed' || phase === 'checking';

  useEffect(() => {
    if (phase === 'notConfirmed') checkAgainRef.current?.focus();
  }, [phase]);

  return (
    <AlertDialog
      open={deletion.isOpen}
      onOpenChange={(open) => {
        if (!open) deletion.close();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isBlocked ? `${title} can't be deleted` : `Delete ${title}?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isBlocked
              ? "This lens has been used on a roll, so it can't be deleted."
              : 'This permanently deletes the lens and its details.'}
            {isBlocked &&
              isOwned &&
              ' If you no longer have it, mark it as no longer owned.'}
          </AlertDialogDescription>
          {notice && (
            <p role="status" className="text-xs">
              {notice}
            </p>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          {isUnsettled ? (
            <>
              <AlertDialogCancel>Close</AlertDialogCancel>
              <Button
                ref={checkAgainRef}
                disabled={phase === 'checking'}
                onClick={() => void deletion.checkAgain()}
              >
                Check again
              </Button>
            </>
          ) : isBlocked ? (
            <>
              <AlertDialogCancel>Close</AlertDialogCancel>
              {isOwned && lens && (
                <Button
                  onClick={() => {
                    deletion.close();
                    onMarkNoLongerOwned(lens);
                  }}
                >
                  Mark as no longer owned
                </Button>
              )}
            </>
          ) : (
            <>
              <AlertDialogCancel disabled={phase === 'deleting'}>
                Cancel
              </AlertDialogCancel>
              {/* Not disabled while deleting, so focus stays; repeated presses are ignored. */}
              <Button
                variant="destructive"
                onClick={() => void deletion.confirm()}
              >
                {phase === 'deleting' ? 'Deleting…' : 'Delete'}
              </Button>
            </>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
