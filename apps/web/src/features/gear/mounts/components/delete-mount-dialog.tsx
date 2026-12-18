import { useTranslations } from 'next-intl';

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

import type { MountDeletion } from '#/features/gear/mounts/hooks/use-delete-mount';

type DeleteMountDialogProps = { deletion: MountDeletion };

/** Delete confirmation for a mount, and its "can't be deleted" version while gear uses it. */
export function DeleteMountDialog({ deletion }: DeleteMountDialogProps) {
  const translate = useTranslations('mounts');
  const { target: mount, isDeleting, notice } = deletion;
  const gearCount = mount?.gearCount ?? 0;
  const isInUse = gearCount > 0;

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
            {translate(isInUse ? 'cantDeleteTitle' : 'deleteTitle', {
              name: mount?.name ?? '',
            })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isInUse
              ? translate('inUse', { count: gearCount })
              : translate('deleteDescription')}
          </AlertDialogDescription>
          {notice && (
            <p role="status" className="text-xs">
              {notice}
            </p>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          {isInUse ? (
            <AlertDialogCancel>{translate('close')}</AlertDialogCancel>
          ) : (
            <>
              <AlertDialogCancel disabled={isDeleting}>
                {translate('cancel')}
              </AlertDialogCancel>
              {/* Not disabled while deleting, so focus stays; repeated presses are ignored. */}
              <Button
                variant="destructive"
                onClick={() => void deletion.confirm()}
              >
                {translate(isDeleting ? 'deleting' : 'delete')}
              </Button>
            </>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
