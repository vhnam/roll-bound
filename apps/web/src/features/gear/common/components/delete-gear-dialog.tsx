import { useEffect, useRef } from 'react';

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

import type { GearNoun } from '#/features/gear/common/constants/gear.constants';
import type { GearDeletion } from '#/features/gear/common/hooks/use-delete-gear';
import {
  type GearItem,
  gearTitle,
} from '#/features/gear/common/lib/gear-inventory';

import { SignInLink } from '#/shared/components/auth/sign-in-link';

type DeleteGearDialogProps<Item extends GearItem> = {
  deletion: GearDeletion<Item>;
  noun: GearNoun['one'];
  /** The way out when the item can't be deleted. */
  onMarkNoLongerOwned: (item: Item) => void;
};

/** Delete confirmation for a camera or item, and its "can't be deleted" version. */
export function DeleteGearDialog<Item extends GearItem>({
  deletion,
  noun,
  onMarkNoLongerOwned,
}: DeleteGearDialogProps<Item>) {
  const { target: item, phase, isBlocked, notice } = deletion;
  const checkAgainRef = useRef<HTMLButtonElement>(null);
  const title = item ? gearTitle(item) : '';
  const isOwned = item?.ownership === 'owned';
  const filmLoaded = item?.deleteBlockedBy === 'filmLoaded';
  // Tells copies apart.
  const identity = [
    item?.nickname && `${item.brand} ${item.model}`,
    item?.serialNumber && `Serial number ${item.serialNumber}`,
  ]
    .filter(Boolean)
    .join(' · ');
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
          {identity && <p className="text-xs">{identity}</p>}
          <AlertDialogDescription>
            {isBlocked
              ? filmLoaded
                ? `This camera has film loaded, so it can't be deleted.`
                : `This ${noun} has been used on a roll, so it can't be deleted.`
              : `This permanently deletes the ${noun} and its details.`}
            {isBlocked &&
              isOwned &&
              !filmLoaded &&
              ' If you no longer have it, mark it as no longer owned.'}
          </AlertDialogDescription>
          {notice && (
            <p role="status" className="text-xs">
              {notice}
              {deletion.needsSignIn && <SignInLink />}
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
              {isOwned && item && !filmLoaded && (
                <Button
                  onClick={() => {
                    deletion.close();
                    onMarkNoLongerOwned(item);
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
