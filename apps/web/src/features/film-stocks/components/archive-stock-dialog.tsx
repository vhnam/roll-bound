import { useQuery } from '@tanstack/react-query';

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

import type { FilmStockStatusActions } from '#/features/film-stocks/hooks/use-film-stock-status';
import {
  useFilmStockWorkspace,
  workspaceStocksQuery,
} from '#/features/film-stocks/hooks/use-film-stock-workspace';

/** Archive confirmation for a catalog stock: how many rolls use it, as a number only. */
export function ArchiveStockDialog({
  actions,
}: {
  actions: FilmStockStatusActions;
}) {
  const workspace = useFilmStockWorkspace();
  const stock = actions.confirming;
  const { data } = useQuery({
    ...workspaceStocksQuery(workspace),
    enabled: stock !== null,
  });
  const row = data?.find((item) => item.id === stock?.id);
  const count = row && 'rollCount' in row ? Number(row.rollCount) : null;

  return (
    <AlertDialog
      open={stock !== null}
      onOpenChange={(open) => {
        if (!open) actions.cancelArchive();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Archive {stock?.brand} {stock?.name}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {count === null
              ? 'Checking how many rolls use it…'
              : `Used on ${count} ${count === 1 ? 'roll' : 'rolls'}. ${count === 1 ? 'It keeps' : 'They keep'} it.`}{' '}
            It leaves discovery and the stock choice for new rolls.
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
