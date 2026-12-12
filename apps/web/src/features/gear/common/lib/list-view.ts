import type { SortingState } from '@tanstack/react-table';

import {
  type Ownership,
  OWNERSHIPS,
} from '#/features/gear/common/constants/gear.constants';

import {
  DEFAULT_PAGING,
  type PagingView,
  readPaging,
  writePaging,
} from '#/shared/lib/list/paging';

/** The value of a filter that shows every item: Ownership, Mount or Format. */
export const ALL_VALUES = 'all';

/** An ownership, or All. */
export type OwnershipFilter = Ownership | typeof ALL_VALUES;

/** The applied search, filters and order of a gear list, as its query string holds them. */
export type ListView = PagingView & {
  search: string;
  ownership: OwnershipFilter;
  filterValue: string;
  favoritesOnly: boolean;
  sorting: SortingState;
};

export const DEFAULT_LIST_VIEW: ListView = {
  search: '',
  // Every item at first (Nam, 2026-12-11).
  ownership: ALL_VALUES,
  filterValue: ALL_VALUES,
  favoritesOnly: false,
  sorting: [],
  ...DEFAULT_PAGING,
};

type ListViewParams = {
  /** The query parameter of the second filter: "format" or "mount". */
  filterParam: string;
  /** The columns that can order the list. */
  sortableIds: ReadonlySet<string>;
};

const OWNERSHIP_FILTERS: readonly string[] = [ALL_VALUES, ...OWNERSHIPS];

/** Reads a list view from a query string. A missing or unknown value is the default. */
export function readListView(
  params: URLSearchParams,
  { filterParam, sortableIds }: ListViewParams
): ListView {
  const ownership = params.get('ownership') ?? '';
  const sort = params.get('sort') ?? '';
  return {
    ...readPaging(params),
    search: params.get('q')?.trim() ?? '',
    ownership: OWNERSHIP_FILTERS.includes(ownership)
      ? (ownership as OwnershipFilter)
      : ALL_VALUES,
    // A value no item has counts as All, in the list.
    filterValue: params.get(filterParam) || ALL_VALUES,
    favoritesOnly: params.get('favorites') === '1',
    sorting: sortableIds.has(sort)
      ? [{ id: sort, desc: params.get('dir') === 'desc' }]
      : [],
  };
}

/** The query string of a list view, without the defaults: "" for the default view. */
export function writeListView(view: ListView, filterParam: string): string {
  const params = new URLSearchParams();
  if (view.search) params.set('q', view.search);
  if (view.ownership !== ALL_VALUES) {
    params.set('ownership', view.ownership);
  }
  if (view.filterValue !== ALL_VALUES) {
    params.set(filterParam, view.filterValue);
  }
  if (view.favoritesOnly) params.set('favorites', '1');
  const [order] = view.sorting;
  if (order) {
    params.set('sort', order.id);
    if (order.desc) params.set('dir', 'desc');
  }
  writePaging(params, view);
  return params.toString();
}
