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

/** Archive confirmation for a catalog item: how many rolls use it, as a number only. */
export function CatalogArchiveDialog({
  open,
  title,
  rollCount,
  isError,
  choice,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  /** The item's name, as the title shows it. */
  title: string;
  /** Null until the count has loaded; left out when the item has no count yet. */
  rollCount?: number | null;
  /** The count could not load. */
  isError?: boolean;
  /** Where new rolls choose the item, translated: "stock choice". */
  choice: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const translate = useTranslations('catalog');
  return (
    <AlertDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onCancel();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {translate('archiveTitle', { title })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {rollCount === undefined
              ? null
              : rollCount === null
                ? isError
                  ? translate('archiveCountFailed')
                  : translate('archiveChecking')
                : translate('archiveUsed', { count: rollCount })}{' '}
            {translate('archiveLeaves', { choice })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{translate('cancel')}</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={rollCount === null}
            onClick={onConfirm}
          >
            {translate('archive')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
