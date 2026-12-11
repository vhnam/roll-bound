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

import type { MountDeletion } from '#/features/admin-mounts/hooks/use-delete-mount';

type DeleteMountDialogProps = { deletion: MountDeletion };

/** Delete confirmation for a mount, and its "can't be deleted" version while gear uses it. */
export function DeleteMountDialog({ deletion }: DeleteMountDialogProps) {
  const { target: mount, isDeleting, notice } = deletion;
  const gearCount = mount?.gearCount ?? 0;
  const isInUse = gearCount > 0;
  const noun = gearCount === 1 ? 'camera or lens' : 'cameras and lenses';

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
            {isInUse
              ? `${mount?.name} can't be deleted`
              : `Delete ${mount?.name}?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isInUse
              ? `Used by ${gearCount} ${noun}, so it cannot be deleted.`
              : 'This deletes the mount from every list. It cannot be undone.'}
          </AlertDialogDescription>
          {notice && (
            <p role="status" className="text-xs">
              {notice}
            </p>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          {isInUse ? (
            <AlertDialogCancel>Close</AlertDialogCancel>
          ) : (
            <>
              <AlertDialogCancel disabled={isDeleting}>
                Cancel
              </AlertDialogCancel>
              {/* Not disabled while deleting, so focus stays; repeated presses are ignored. */}
              <Button
                variant="destructive"
                onClick={() => void deletion.confirm()}
              >
                {isDeleting ? 'Deleting…' : 'Delete'}
              </Button>
            </>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
