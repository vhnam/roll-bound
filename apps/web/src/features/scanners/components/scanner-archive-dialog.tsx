import { skipToken, useQuery } from '@tanstack/react-query';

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
import { useScannerWorkspace } from '#/features/scanners/hooks/use-scanner-workspace';
export function ScannerArchiveDialog({
  actions,
}: {
  actions: ReturnType<typeof useScannerStatus>;
}) {
  const { fetchReferenceCounts } = useScannerWorkspace();
  const counts = useQuery({
    queryKey: ['scanner-archive-counts', actions.confirming?.id],
    queryFn:
      actions.confirming && fetchReferenceCounts
        ? ({ signal }) => fetchReferenceCounts(signal)
        : skipToken,
    staleTime: 0,
  });
  const scanner = counts.data?.find(
    (item) => item.id === actions.confirming?.id
  );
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
            {scanner
              ? `Used by ${scanner.labCount} labs and ${scanner.scanCount} scans.`
              : counts.isError
                ? 'Could not check references. Try again later.'
                : 'Checking references…'}{' '}
            Those records keep the scanner. It will no longer be available for
            new selections.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={!scanner || counts.isFetching}
            onClick={actions.confirmArchive}
          >
            Archive
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
