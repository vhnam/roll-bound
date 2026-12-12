import type { UseQueryResult } from '@tanstack/react-query';
import {
  columnVisibilityFeature,
  type ColumnDef,
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  type SortingState,
  tableFeatures,
  type Updater,
  useTable,
} from '@tanstack/react-table';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

import {
  type GearNoun,
  type Ownership,
  OWNERSHIP_LABELS,
} from '#/features/gear/common/constants/gear.constants';
import {
  type GearItem,
  gearTitle,
  matchesSearch,
  type OwnedGear,
  shortIds,
} from '#/features/gear/common/lib/gear-inventory';
import {
  ALL_VALUES,
  type ListView,
  type OwnershipFilter,
  readListView,
  writeListView,
} from '#/features/gear/common/lib/list-view';

import { useListMessage } from '#/shared/hooks/use-list-message';
import { rememberListQuery } from '#/shared/lib/list/list-query';
import { paginate } from '#/shared/lib/list/paging';

import type { GearWrites } from './gear-writes';
import { useDeleteGear } from './use-delete-gear';
import { useGearRowActions } from './use-gear-row-actions';

const features = tableFeatures({
  columnVisibilityFeature,
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
});

/** The column helper for a gear list's columns. */
export const gearColumnHelper = <Item extends GearItem>() =>
  createColumnHelper<typeof features, Item>();

export type FilterOption = { value: string; label: string };

type GearListConfig<Item extends GearItem> = {
  /** The list query of this gear type. */
  result: UseQueryResult<Item[]>;
  // The library's own column type: each column has its own value type.
  // oxlint-disable-next-line typescript/no-explicit-any
  columns: ColumnDef<typeof features, Item, any>[];
  /** The filter after Ownership: Mount for lenses, Format for cameras. */
  filter: {
    label: string;
    /** Its query parameter: "mount" or "format". */
    param: string;
    /** The filter value of an item. */
    valueOf: (item: Item) => string;
    /** Only values some item has, in their set order. */
    options: (items: Item[]) => FilterOption[];
  };
  noun: GearNoun;
  ids: {
    nameId: (id: string) => string;
    ownershipFilterId: string;
    addId: string;
  };
  paths: { details: (id: string) => string; edit: (id: string) => string };
  writes: GearWrites<Item>;
  /** What search and short IDs read; a camera adds its built-in lens's serial number. */
  inventoryFields?: (item: Item) => OwnedGear;
};

const NO_IDS: ReadonlySet<string> = new Set();

/** A camera or lens list: search, filters, order, the star, row actions and delete. */
export function useGearList<Item extends GearItem>({
  result,
  columns,
  filter,
  noun,
  ids,
  paths,
  writes,
  inventoryFields = (item) => item,
}: GearListConfig<Item>) {
  const router = useRouter();
  const items = useMemo(() => result.data ?? [], [result.data]);
  const pluralize = (count: number) => (count === 1 ? noun.one : noun.many);

  // The applied search, filters and order live in the query string, so Back, a reload and a link keep them.
  const viewParams = {
    filterParam: filter.param,
    sortableIds: new Set(
      columns.flatMap((column) =>
        column.id && column.sortFn ? [column.id] : []
      )
    ),
  };
  const view = readListView(useSearchParams(), viewParams);
  const {
    search: appliedSearch,
    ownership,
    filterValue,
    favoritesOnly,
    sorting,
    page,
    pageSize,
  } = view;
  // The text being typed; it applies only on Search.
  const [searchText, setSearchText] = useState(appliedSearch);
  // Unstarred under Favorites only: kept in place until the list changes, so a second tap undoes it.
  const [keptIds, setKeptIds] = useState(NO_IDS);
  // An element ID to focus after the next render, once the list shows the change.
  const focusTarget = useRef<string | null>(null);
  const focusAfterRender = (elementId: string | null) => {
    focusTarget.current = elementId;
  };

  const messages = useListMessage();
  const rowActions = useGearRowActions({
    writes,
    messages,
    focusAfterRender,
    nameId: ids.nameId,
    ownershipFilterId: ids.ownershipFilterId,
  });

  const filterOptions = filter.options(items);
  const showFilter = filterOptions.length >= 2;
  // A value no item has any more (after a deletion or a reload) counts as All.
  const isFilterPresent = filterOptions.some(
    (option) => option.value === filterValue
  );
  const effectiveFilter =
    showFilter && isFilterPresent ? filterValue : ALL_VALUES;
  const shortIdById = shortIds(items.map(inventoryFields));

  const isFiltered =
    appliedSearch !== '' || effectiveFilter !== ALL_VALUES || favoritesOnly;
  const matches = (item: Item) =>
    matchesSearch(inventoryFields(item), appliedSearch) &&
    (effectiveFilter === ALL_VALUES ||
      filter.valueOf(item) === effectiveFilter) &&
    (!favoritesOnly || item.favorite || keptIds.has(item.id));

  const counts = {
    owned: { total: 0, matches: 0 },
    previouslyOwned: { total: 0, matches: 0 },
    all: { total: 0, matches: 0 },
  };
  for (const item of items) {
    const isMatch = matches(item);
    for (const key of [item.ownership, ALL_VALUES] as const) {
      counts[key].total += 1;
      if (isMatch) counts[key].matches += 1;
    }
  }
  const rows = items.filter(
    (item) =>
      (ownership === ALL_VALUES || item.ownership === ownership) &&
      matches(item)
  );
  // Under All, no other ownership list holds more matches.
  const otherOwnership: Ownership | null =
    ownership === ALL_VALUES
      ? null
      : ownership === 'owned'
        ? 'previouslyOwned'
        : 'owned';
  // The Ownership column tells the rows apart only when All mixes them.
  const showOwnershipColumn = ownership === ALL_VALUES;

  const onSortingChange = (updater: Updater<SortingState>) =>
    changeView({
      sorting: typeof updater === 'function' ? updater(sorting) : updater,
    });
  const table = useTable({
    features,
    columns,
    data: rows,
    getRowId: (item) => item.id,
    state: { sorting, columnVisibility: { ownership: showOwnershipColumn } },
    onSortingChange,
    enableSortingRemoval: false,
    enableMultiSort: false,
    sortDescFirst: false,
  });
  const sortedRows = table.getRowModel().rows.map((row) => row.original);
  const paging = {
    ...paginate(sortedRows, { page, pageSize }),
    setPage: (next: number) => changeView({ page: next }),
    setPageSize: (next: number) => changeView({ pageSize: next, page: 1 }),
  };

  const deletion = useDeleteGear({
    writes,
    noun: noun.one,
    onDeleted: (item) => {
      const nextId = nextFocusId(item.id);
      focusAfterRender(nextId ? ids.nameId(nextId) : ids.addId);
      // Was the deleted item the last one with the chosen filter value?
      const leftFilter =
        filterValue !== ALL_VALUES &&
        filter.valueOf(item) === filterValue &&
        !items.some(
          (other) =>
            other.id !== item.id && filter.valueOf(other) === filterValue
        );
      if (leftFilter) changeView({ filterValue: ALL_VALUES });
      messages.show({
        title: `${gearTitle(item)} was deleted${leftFilter ? `. The ${filter.label.toLowerCase()} filter now shows all ${noun.many}.` : ''}`,
      });
    },
  });

  // For the breadcrumb on this list's item screens.
  const viewQuery = writeListView(view, filter.param);
  useEffect(() => {
    rememberListQuery(window.location.pathname, viewQuery);
  }, [viewQuery]);

  // No dependencies: runs after every render, and acts only when a target is set.
  useEffect(() => {
    if (!focusTarget.current) return;
    document.getElementById(focusTarget.current)?.focus();
    focusTarget.current = null;
  });

  /** The row that takes focus when `id` leaves the list: the next one, else the one before. */
  function nextFocusId(id: string) {
    const index = sortedRows.findIndex((item) => item.id === id);
    return (sortedRows[index + 1] ?? sortedRows[index - 1])?.id ?? null;
  }

  /** Writes a change to the query string. Replaces the history entry, so Back leaves the list. */
  function changeView(change: Partial<ListView>) {
    // Read the URL now, not the render's view: a delete can finish after other changes.
    const current = readListView(
      new URLSearchParams(window.location.search),
      viewParams
    );
    // Any change but a page change starts again at page 1.
    const query = writeListView(
      { ...current, page: 1, ...change },
      filter.param
    );
    const { pathname } = window.location;
    // Next.js syncs useSearchParams with replaceState, without a server request.
    window.history.replaceState(
      null,
      '',
      query ? `${pathname}?${query}` : pathname
    );
    setKeptIds(NO_IDS);
  }

  function applySearch() {
    const query = searchText.trim();
    setSearchText(query);
    changeView({ search: query });
  }

  function changeOwnership(value: OwnershipFilter) {
    changeView({ ownership: value });
  }

  function changeFilter(value: string) {
    changeView({ filterValue: value });
  }

  function toggleFavoritesOnly() {
    changeView({ favoritesOnly: !favoritesOnly });
  }

  /** Resets the search and every filter; keeps the order. */
  function clear() {
    setSearchText('');
    changeView({
      search: '',
      ownership: ALL_VALUES,
      filterValue: ALL_VALUES,
      favoritesOnly: false,
    });
  }

  function toggleFavorite(item: Item) {
    if (favoritesOnly && item.favorite) {
      setKeptIds((current) => new Set(current).add(item.id));
    }
    rowActions.toggleFavorite(item);
  }

  const { total, matches: shown } = counts[ownership];
  const countNoun =
    ownership === ALL_VALUES
      ? pluralize(total)
      : `${OWNERSHIP_LABELS[ownership].toLowerCase()} ${pluralize(total)}`;
  const resultsLine =
    (isFiltered
      ? `${shown} of ${total} ${countNoun}`
      : `${total} ${countNoun}`) +
    (appliedSearch ? ` for “${appliedSearch}”` : '');

  return {
    status: result.isPending
      ? ('loading' as const)
      : result.isError
        ? ('error' as const)
        : ('ready' as const),
    retry: () => void result.refetch(),
    isRetrying: result.isFetching,
    hasGear: items.length > 0,
    table,
    rows: sortedRows,
    paging,
    shortIdById,
    search: { text: searchText, setText: setSearchText, apply: applySearch },
    ownership: {
      value: ownership,
      set: changeOwnership,
      // From an empty state: its button leaves the page, so focus moves to the filter it changed.
      show: (value: OwnershipFilter) => {
        changeOwnership(value);
        focusAfterRender(ids.ownershipFilterId);
      },
      counts,
      other: otherOwnership,
      showColumn: showOwnershipColumn,
      filterId: ids.ownershipFilterId,
    },
    filter: {
      label: filter.label,
      isVisible: showFilter,
      value: effectiveFilter,
      set: changeFilter,
      options: filterOptions,
    },
    favoritesOnly: { value: favoritesOnly, toggle: toggleFavoritesOnly },
    isFiltered,
    showClear: isFiltered || ownership !== ALL_VALUES || searchText !== '',
    clear,
    resultsLine,
    totalInOwnership: total,
    pending: rowActions.pending,
    toggleFavorite,
    // Under All the row stays, so its name keeps focus.
    changeOwnership: (item: Item) =>
      rowActions.changeOwnership(
        item,
        ownership === ALL_VALUES ? item.id : nextFocusId(item.id)
      ),
    deletion,
    openItem: (id: string) => router.push(paths.details(id)),
    editItem: (id: string) => router.push(paths.edit(id)),
  };
}

export type GearList<Item extends GearItem = GearItem> = ReturnType<
  typeof useGearList<Item>
>;
