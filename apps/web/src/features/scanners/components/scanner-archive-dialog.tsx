import { skipToken, useQuery } from '@tanstack/react-query';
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

import type { useScannerStatus } from '#/features/scanners/hooks/use-scanner-status';
import { useScannerWorkspace } from '#/features/scanners/hooks/use-scanner-workspace';
export function ScannerArchiveDialog({
  actions,
}: {
  actions: ReturnType<typeof useScannerStatus>;
}) {
  const translate = useTranslations('scanners');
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
            {translate('archiveTitle', {
              name: actions.confirming?.name ?? '',
            })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {scanner
              ? translate('archiveUsed', {
                  labs: scanner.labCount,
                  scans: scanner.scanCount,
                })
              : counts.isError
                ? translate('archiveFailed')
                : translate('archiveChecking')}{' '}
            {translate('archiveKeeps')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{translate('cancel')}</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={!scanner || counts.isFetching}
            onClick={actions.confirmArchive}
          >
            {translate('archive')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
