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

import type { useScannerStatus } from '#/features/scanners/hooks/use-scanner-status';
export function ScannerArchiveDialog({
  actions,
}: {
  actions: ReturnType<typeof useScannerStatus>;
}) {
  return (
    <AlertDialog
      open={actions.confirming !== null}
      onOpenChange={(open) => {
        if (!open) actions.cancelArchive();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Archive {actions.confirming?.name}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Labs and scans keep this scanner. It will no longer be available for
            new selections.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button variant="destructive" onClick={actions.confirmArchive}>
            Archive
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
