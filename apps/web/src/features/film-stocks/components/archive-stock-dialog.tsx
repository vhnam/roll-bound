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
import { useFilmStockWorkspace } from '#/features/film-stocks/hooks/use-film-stock-workspace';
import { fetchCatalogStocks } from '#/features/film-stocks/queries/film-stock-catalog.apis';

/** Archive confirmation for a catalog stock: how many rolls use it, as a number only. */
export function ArchiveStockDialog({
  actions,
}: {
  actions: FilmStockStatusActions;
}) {
  const workspace = useFilmStockWorkspace();
  const stock = actions.confirming;
  // Only the catalog confirms archiving, and its list rows carry the roll count.
  const { data, isError } = useQuery({
    queryKey: workspace.queryKey,
    queryFn: ({ signal }) => fetchCatalogStocks(signal),
    enabled: stock !== null,
  });
  const count = data?.find((item) => item.id === stock?.id)?.rollCount ?? null;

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
              ? isError
                ? 'Could not check how many rolls use it. Try again later.'
                : 'Checking how many rolls use it…'
              : `Used on ${count} ${count === 1 ? 'roll' : 'rolls'}. ${count === 1 ? 'It keeps' : 'They keep'} it.`}{' '}
            It leaves discovery and the stock choice for new rolls.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={count === null}
            onClick={actions.confirmArchive}
          >
            Archive
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
