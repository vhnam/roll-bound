import type { Lab, LabDetail } from '@roll-bound/contracts';

import { countryName } from '#/features/labs/constants/labs.constants';
import { personalLabRules } from '#/features/labs/lib/lab-scope';

import {
  compareText,
  normalizeSearch,
  readCatalogQuery,
  type SortDirection,
  writeCatalogQuery,
} from '#/shared/lib/catalog/catalog-query';
import type {
  CatalogScopeRules,
  CatalogSource,
  CatalogStatusFilter,
} from '#/shared/lib/catalog/catalog-scope';

export type LabSort = 'name' | 'city' | 'favorites';

/** A lab as shown; only the caller's own routes carry the caller's star and notes. */
export type ListedLab = Lab &
  Partial<Pick<LabDetail, 'favorite' | 'preferenceVersion' | 'notes'>>;

export type LabFilters = {
  source: CatalogSource;
  status: CatalogStatusFilter;
  search: string;
  favoritesOnly: boolean;
  sort: LabSort;
  direction: SortDirection;
};

export const DEFAULT_LAB_FILTERS: LabFilters = {
  source: 'all',
  status: 'all',
  search: '',
  favoritesOnly: false,
  sort: 'name',
  direction: 'asc',
};

/** "Address, City, Country", from what is recorded. */
export const labAddress = (lab: Lab, locale?: string) =>
  [lab.address, lab.city, lab.country && countryName(lab.country, locale)]
    .filter(Boolean)
    .join(', ');

/** Whether the search or Favorites only narrows the list; the tabs and sorting do not count. */
export const hasActiveFilters = (filters: LabFilters) =>
  !!filters.search || filters.favoritesOnly;

const NO_IDS: ReadonlySet<string> = new Set();

export function matchesLab(
  lab: ListedLab,
  filters: LabFilters,
  rules: CatalogScopeRules = personalLabRules,
  kept: ReadonlySet<string> = NO_IDS,
  /** The language that country names are searched in. */
  locale?: string
) {
  if (!rules.isInScope(lab, filters)) return false;
  if (filters.favoritesOnly && !lab.favorite && !kept.has(lab.id)) return false;
  const needle = normalizeSearch(filters.search);
  return (
    !needle ||
    [
      lab.name,
      lab.city ?? '',
      lab.country ? countryName(lab.country, locale) : '',
    ].some((value) => normalizeSearch(value).includes(needle))
  );
}

function compareLabs(left: ListedLab, right: ListedLab, filters: LabFilters) {
  let comparison = 0;
  if (filters.sort === 'favorites') {
    // Favorites stay first either way; the direction orders names within each group.
    comparison = Number(!left.favorite) - Number(!right.favorite);
    if (!comparison) {
      comparison = compareText(left.name, right.name);
      if (filters.direction === 'desc') comparison *= -1;
    }
  } else if (filters.sort === 'city') {
    // Labs without a city go last, whichever way the list is sorted.
    if (!left.city || !right.city) {
      comparison = Number(!left.city) - Number(!right.city);
    } else {
      comparison = compareText(left.city, right.city);
      if (filters.direction === 'desc') comparison *= -1;
    }
  } else {
    comparison = compareText(left.name, right.name);
    if (filters.direction === 'desc') comparison *= -1;
  }
  return (
    comparison ||
    compareText(left.name, right.name) ||
    left.id.localeCompare(right.id)
  );
}

export function filterLabs<Item extends ListedLab>(
  labs: Item[],
  filters: LabFilters,
  rules: CatalogScopeRules = personalLabRules,
  /** Unstarred under Favorites only, but kept in place until the list changes. */
  kept?: ReadonlySet<string>,
  locale?: string
) {
  return labs
    .filter((lab) => matchesLab(lab, filters, rules, kept, locale))
    .sort((left, right) => compareLabs(left, right, filters));
}

export function readLabFilters(params: URLSearchParams): LabFilters {
  const sort = params.get('sort');
  return {
    ...DEFAULT_LAB_FILTERS,
    ...readCatalogQuery(params),
    search: params.get('search') ?? '',
    favoritesOnly: params.get('favorites') === '1',
    sort: sort === 'city' || sort === 'favorites' ? sort : 'name',
  };
}

export function writeLabFilters(filters: LabFilters) {
  return writeCatalogQuery(filters, (params) => {
    if (filters.search) params.set('search', filters.search);
    if (filters.favoritesOnly) params.set('favorites', '1');
    if (filters.sort !== 'name') params.set('sort', filters.sort);
  });
}
