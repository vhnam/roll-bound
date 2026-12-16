import type { FilmStock } from '#/features/film-stocks/queries';

import type { FilmStockFilters } from './film-stock-inventory';

type Tab = string;

/** What differs between the personal list and the admin catalog. */
export type FilmStockScopeRules = {
  scope: FilmStock['scope'];
  /** Whether the list shows `stock` at all, before search and the other filters. */
  isInScope: (stock: FilmStock, filters: FilmStockFilters) => boolean;
  /** Whether the stock can be edited here. */
  canEdit: (stock: FilmStock) => boolean;
  /** Whether the stock's row offers Restore. */
  canRestore: (stock: FilmStock) => boolean;
  /** Whether the list is showing the rows that offer Restore. */
  showsRestorable: (filters: FilmStockFilters) => boolean;
  /** Whether the stock can be chosen as an original. */
  allowsOriginal: (stock: FilmStock) => boolean;
  emptyDescription: string;
  tabs: {
    label: string;
    values: readonly Tab[];
    labels: Record<Tab, string>;
    selected: (filters: FilmStockFilters) => Tab;
    /** The filters after picking `tab`. */
    pick: (filters: FilmStockFilters, tab: Tab) => FilmStockFilters;
  };
};

export const personalRules: FilmStockScopeRules = {
  scope: 'personal',
  isInScope: (stock, filters) => {
    // Only personal stocks can be restored here, so archived catalog ones never show.
    if (filters.source === 'archived')
      return stock.scope === 'personal' && stock.status === 'archived';
    if (stock.status === 'archived') return false;
    if (filters.source === 'catalog') return stock.scope === 'public';
    if (filters.source === 'mine') return stock.scope === 'personal';
    return true;
  },
  canEdit: (stock) => stock.scope === 'personal',
  canRestore: (stock) =>
    stock.scope === 'personal' && stock.status === 'archived',
  showsRestorable: (filters) => filters.source === 'archived',
  allowsOriginal: () => true,
  emptyDescription: 'Add your own to see it here.',
  tabs: {
    label: 'Source',
    values: ['all', 'catalog', 'mine', 'archived'],
    labels: {
      all: 'All',
      catalog: 'Catalog',
      mine: 'Mine',
      archived: 'Archived',
    },
    selected: (filters) => filters.source,
    pick: (filters, tab) => ({
      ...filters,
      source: tab as FilmStockFilters['source'],
    }),
  },
};

export const catalogRules: FilmStockScopeRules = {
  scope: 'public',
  isInScope: (stock, filters) =>
    stock.scope === 'public' &&
    (filters.status === 'all' || stock.status === filters.status),
  canEdit: (stock) => stock.scope === 'public',
  // The catalog restores from the row menu.
  canRestore: () => false,
  showsRestorable: () => false,
  allowsOriginal: (stock) => stock.scope === 'public',
  emptyDescription: 'Add a catalog stock to see it here.',
  tabs: {
    label: 'Status',
    values: ['all', 'active', 'archived'],
    labels: { all: 'All', active: 'Active', archived: 'Archived' },
    selected: (filters) => filters.status,
    pick: (filters, tab) => ({
      ...filters,
      status: tab as FilmStockFilters['status'],
    }),
  },
};
