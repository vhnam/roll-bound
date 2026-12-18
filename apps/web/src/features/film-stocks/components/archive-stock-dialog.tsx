import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import type { FilmStockStatusActions } from '#/features/film-stocks/hooks/use-film-stock-status';
import { useFilmStockWorkspace } from '#/features/film-stocks/hooks/use-film-stock-workspace';
import { fetchCatalogStocks } from '#/features/film-stocks/queries/film-stock-catalog.apis';

import { CatalogArchiveDialog } from '#/shared/components/catalog/catalog-archive-dialog';

/** Archive confirmation for a catalog stock: how many rolls use it, as a number only. */
export function ArchiveStockDialog({
  actions,
}: {
  actions: FilmStockStatusActions;
}) {
  const translate = useTranslations('filmStocks');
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
    <CatalogArchiveDialog
      open={stock !== null}
      title={`${stock?.brand} ${stock?.name}`}
      rollCount={count}
      isError={isError}
      choice={translate('choice')}
      onCancel={actions.cancelArchive}
      onConfirm={actions.confirmArchive}
    />
  );
}
