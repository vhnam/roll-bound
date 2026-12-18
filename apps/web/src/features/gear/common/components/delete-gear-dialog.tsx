import { useTranslations } from 'next-intl';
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
  const translate = useTranslations('gear.delete');
  const { target: item, phase, isBlocked, notice } = deletion;
  const checkAgainRef = useRef<HTMLButtonElement>(null);
  const title = item ? gearTitle(item) : '';
  const isOwned = item?.ownership === 'owned';
  const filmLoaded = item?.deleteBlockedBy === 'filmLoaded';
  // Tells copies apart.
  const identity = [
    item?.nickname && `${item.brand} ${item.model}`,
    item?.serialNumber &&
      translate('serialNumber', { serial: item.serialNumber }),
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
            {isBlocked
              ? translate('blockedTitle', { title })
              : translate('title', { title })}
          </AlertDialogTitle>
          {identity && <p className="text-xs">{identity}</p>}
          <AlertDialogDescription>
            {isBlocked
              ? filmLoaded
                ? translate('blockedLoaded')
                : translate('blockedUsed', { type: noun })
              : translate('description', { type: noun })}
            {isBlocked && isOwned && !filmLoaded && ` ${translate('markHint')}`}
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
              <AlertDialogCancel>{translate('close')}</AlertDialogCancel>
              <Button
                ref={checkAgainRef}
                disabled={phase === 'checking'}
                onClick={() => void deletion.checkAgain()}
              >
                {translate('checkAgain')}
              </Button>
            </>
          ) : isBlocked ? (
            <>
              <AlertDialogCancel>{translate('close')}</AlertDialogCancel>
              {isOwned && item && !filmLoaded && (
                <Button
                  onClick={() => {
                    deletion.close();
                    onMarkNoLongerOwned(item);
                  }}
                >
                  {translate('markNoLongerOwned')}
                </Button>
              )}
            </>
          ) : (
            <>
              <AlertDialogCancel disabled={phase === 'deleting'}>
                {translate('cancel')}
              </AlertDialogCancel>
              {/* Not disabled while deleting, so focus stays; repeated presses are ignored. */}
              <Button
                variant="destructive"
                onClick={() => void deletion.confirm()}
              >
                {phase === 'deleting'
                  ? translate('deleting')
                  : translate('delete')}
              </Button>
            </>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
