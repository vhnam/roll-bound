import type { FilmStock } from '#/features/film-stocks/queries';

import {
  type CatalogScopeRules,
  catalogScopeRules,
  personalScopeRules,
} from '#/shared/lib/catalog/catalog-scope';

/** What differs between the personal list and the admin catalog. */
export type FilmStockScopeRules = CatalogScopeRules & {
  /** Whether the stock can be chosen as an original. */
  allowsOriginal: (stock: FilmStock) => boolean;
  emptyDescription: string;
};

export const personalRules: FilmStockScopeRules = {
  ...personalScopeRules,
  allowsOriginal: () => true,
  emptyDescription: 'Add your own to see it here.',
};

export const catalogRules: FilmStockScopeRules = {
  ...catalogScopeRules,
  allowsOriginal: (stock) => stock.scope === 'public',
  emptyDescription: 'Add a catalog stock to see it here.',
};
