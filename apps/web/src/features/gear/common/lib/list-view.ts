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
  /** The chosen value of each other filter, by its parameter; absent is All. */
  filterValues: Record<string, string>;
  favoritesOnly: boolean;
  sorting: SortingState;
};

export const DEFAULT_LIST_VIEW: ListView = {
  search: '',
  // Every item at first (Nam, 2026-12-11).
  ownership: ALL_VALUES,
  filterValues: {},
  favoritesOnly: false,
  sorting: [],
  ...DEFAULT_PAGING,
};

type ListViewParams = {
  /** The query parameters of the filters after Ownership: "format", "mount". */
  filterParams: readonly string[];
  /** The columns that can order the list. */
  sortableIds: ReadonlySet<string>;
};

const OWNERSHIP_FILTERS: readonly string[] = [ALL_VALUES, ...OWNERSHIPS];

/** Reads a list view from a query string. A missing or unknown value is the default. */
export function readListView(
  params: URLSearchParams,
  { filterParams, sortableIds }: ListViewParams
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
    filterValues: Object.fromEntries(
      filterParams.flatMap((param) => {
        const value = params.get(param);
        return value && value !== ALL_VALUES ? [[param, value]] : [];
      })
    ),
    favoritesOnly: params.get('favorites') === '1',
    sorting: sortableIds.has(sort)
      ? [{ id: sort, desc: params.get('dir') === 'desc' }]
      : [],
  };
}

/** The query string of a list view, without the defaults: "" for the default view. */
export function writeListView(view: ListView): string {
  const params = new URLSearchParams();
  if (view.search) params.set('q', view.search);
  if (view.ownership !== ALL_VALUES) {
    params.set('ownership', view.ownership);
  }
  for (const [param, value] of Object.entries(view.filterValues)) {
    if (value !== ALL_VALUES) params.set(param, value);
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
