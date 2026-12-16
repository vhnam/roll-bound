/** A row of a catalog that holds public rows and each account's personal rows. */
export type CatalogItem = {
  scope: 'public' | 'personal';
  status: 'active' | 'archived';
};

export type CatalogSource = 'all' | 'catalog' | 'mine' | 'archived';
export type CatalogStatusFilter = 'all' | 'active' | 'archived';

/** The list filters that the scope rules read: Source tabs and Status tabs. */
export type CatalogFilters = {
  source: CatalogSource;
  status: CatalogStatusFilter;
};

type Tab = string;

/** What differs between the personal list and the admin catalog. */
export type CatalogScopeRules = {
  scope: CatalogItem['scope'];
  /** Whether the list shows `item` at all, before search and the other filters. */
  isInScope: (item: CatalogItem, filters: CatalogFilters) => boolean;
  /** Whether the item can be edited here. */
  canEdit: (item: CatalogItem) => boolean;
  /** Whether the item's row offers Restore. */
  canRestore: (item: CatalogItem) => boolean;
  /** Whether the list is showing the rows that offer Restore. */
  showsRestorable: (filters: CatalogFilters) => boolean;
  tabs: {
    label: string;
    values: readonly Tab[];
    labels: Record<Tab, string>;
    selected: (filters: CatalogFilters) => Tab;
    /** The filters after picking `tab`. */
    pick: <Filters extends CatalogFilters>(
      filters: Filters,
      tab: Tab
    ) => Filters;
  };
};

/** The personal list: Source tabs All, Catalog, Mine and Archived. */
export const personalScopeRules: CatalogScopeRules = {
  scope: 'personal',
  isInScope: (item, filters) => {
    // Only personal items can be restored here, so archived catalog ones never show.
    if (filters.source === 'archived')
      return item.scope === 'personal' && item.status === 'archived';
    if (item.status === 'archived') return false;
    if (filters.source === 'catalog') return item.scope === 'public';
    if (filters.source === 'mine') return item.scope === 'personal';
    return true;
  },
  canEdit: (item) => item.scope === 'personal',
  canRestore: (item) => item.scope === 'personal' && item.status === 'archived',
  showsRestorable: (filters) => filters.source === 'archived',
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
    pick: (filters, tab) => ({ ...filters, source: tab as CatalogSource }),
  },
};

/** The admin catalog: public rows only, with Status tabs All, Active and Archived. */
export const catalogScopeRules: CatalogScopeRules = {
  scope: 'public',
  isInScope: (item, filters) =>
    item.scope === 'public' &&
    (filters.status === 'all' || item.status === filters.status),
  canEdit: (item) => item.scope === 'public',
  // The catalog restores from the row menu.
  canRestore: () => false,
  showsRestorable: () => false,
  tabs: {
    label: 'Status',
    values: ['all', 'active', 'archived'],
    labels: { all: 'All', active: 'Active', archived: 'Archived' },
    selected: (filters) => filters.status,
    pick: (filters, tab) => ({
      ...filters,
      status: tab as CatalogStatusFilter,
    }),
  },
};

/** The tabs of `rules`, each with how many rows `count` finds under it. */
export function catalogTabs<Filters extends CatalogFilters>(
  rules: CatalogScopeRules,
  filters: Filters,
  count: (filters: Filters) => number
) {
  return rules.tabs.values.map((value) => ({
    value,
    label: rules.tabs.labels[value]!,
    selected: rules.tabs.selected(filters) === value,
    count: count(rules.tabs.pick(filters, value)),
  }));
}
