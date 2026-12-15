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
  /** Whether the stock can be chosen as an original. */
  allowsOriginal: (stock: FilmStock) => boolean;
  /** The "Show archived" toggle only exists for a person's own stocks. */
  hasArchivedToggle: (filters: FilmStockFilters) => boolean;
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
    if (filters.source === 'catalog' && stock.scope !== 'public') return false;
    if (filters.source === 'mine' && stock.scope !== 'personal') return false;
    // Catalog stocks show only while active; personal ones also when archived and asked for.
    if (stock.scope === 'public') return stock.status === 'active';
    return (
      stock.status !== 'archived' ||
      (filters.source === 'mine' && filters.showArchived)
    );
  },
  canEdit: (stock) => stock.scope === 'personal',
  allowsOriginal: () => true,
  hasArchivedToggle: (filters) => filters.source === 'mine',
  emptyDescription: 'Add your own to see it here.',
  tabs: {
    label: 'Source',
    values: ['all', 'catalog', 'mine'],
    labels: { all: 'All', catalog: 'Catalog', mine: 'Mine' },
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
  allowsOriginal: (stock) => stock.scope === 'public',
  hasArchivedToggle: () => false,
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
