import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import {
  useFilmStockWorkspace,
  workspaceStockQuery,
} from '#/features/film-stocks/hooks/use-film-stock-workspace';
import { type FilmStock, filmStockKeys } from '#/features/film-stocks/queries';
import {
  toFilmStockFields,
  toFilmStockFormValues,
} from '#/features/film-stocks/schema/film-stock-form.schema';

import {
  type CatalogStatusActions,
  useCatalogStatus,
} from '#/shared/hooks/use-catalog-status';

export function useFilmStockStatus({
  fadeRestored = false,
}: {
  /** Restoring takes the row out of the list, so it fades first. */
  fadeRestored?: boolean;
} = {}) {
  const translate = useTranslations('filmStocks');
  const workspace = useFilmStockWorkspace();
  const queryClient = useQueryClient();
  return useCatalogStatus<FilmStock>({
    noun: translate('noun'),
    queryKey: filmStockKeys.all,
    update: (stock, status) =>
      workspace.updateStock({
        id: stock.id,
        ...toFilmStockFields(toFilmStockFormValues(stock)),
        status,
        expectedVersion: stock.version,
      }),
    read: (id) => queryClient.fetchQuery(workspaceStockQuery(workspace, id)),
    confirmArchive: workspace.confirmArchive,
    fadeRestored,
  });
}

export type FilmStockStatusActions = CatalogStatusActions<FilmStock>;
