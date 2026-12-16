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
  /** Where new rolls choose the item: "stock choice". */
  choice: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onCancel();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Archive {title}?</AlertDialogTitle>
          <AlertDialogDescription>
            {rollCount === undefined
              ? null
              : rollCount === null
                ? isError
                  ? 'Could not check how many rolls use it. Try again later.'
                  : 'Checking how many rolls use it…'
                : `Used on ${rollCount} ${rollCount === 1 ? 'roll' : 'rolls'}. ${rollCount === 1 ? 'It keeps' : 'They keep'} it.`}{' '}
            It leaves discovery and the {choice} for new rolls.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={rollCount === null}
            onClick={onConfirm}
          >
            Archive
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
