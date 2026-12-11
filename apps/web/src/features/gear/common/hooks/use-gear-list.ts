import type { UseQueryResult } from '@tanstack/react-query';
import {
  type ColumnDef,
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  type SortingState,
  tableFeatures,
  type Updater,
  useTable,
} from '@tanstack/react-table';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

import { useListMessage } from '@/shared/hooks/use-list-message';

import {
  type GearItem,
  gearTitle,
  matchesSearch,
  type OwnedGear,
  shortIds,
} from '../gear-inventory';
import { type Ownership, OWNERSHIP_LABELS } from '../gear.constants';
import type { GearWrites } from './gear-writes';
import { useDeleteGear } from './use-delete-gear';
import { useGearRowActions } from './use-gear-row-actions';

/** The value of the second filter (Mount or Format) that shows every item. */
export const ALL_VALUES = 'all';

const features = tableFeatures({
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
    /** The filter value of an item. */
    valueOf: (item: Item) => string;
    /** Only values some item has, in their set order. */
    options: (items: Item[]) => FilterOption[];
  };
  noun: { one: string; many: string };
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

  const [searchText, setSearchText] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [ownership, setOwnership] = useState<Ownership>('owned');
  const [filterValue, setFilterValue] = useState(ALL_VALUES);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([]);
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
  };
  for (const item of items) {
    counts[item.ownership].total += 1;
    if (matches(item)) counts[item.ownership].matches += 1;
  }
  const rows = items.filter(
    (item) => item.ownership === ownership && matches(item)
  );
  const otherOwnership: Ownership =
    ownership === 'owned' ? 'previouslyOwned' : 'owned';

  const onSortingChange = (updater: Updater<SortingState>) => {
    setSorting(updater);
    setKeptIds(NO_IDS);
  };
  const table = useTable({
    features,
    columns,
    data: rows,
    getRowId: (item) => item.id,
    state: { sorting },
    onSortingChange,
    enableSortingRemoval: false,
    enableMultiSort: false,
    sortDescFirst: false,
  });
  const sortedRows = table.getRowModel().rows.map((row) => row.original);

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
      if (leftFilter) setFilterValue(ALL_VALUES);
      messages.show({
        title: `${gearTitle(item)} was deleted${leftFilter ? `. The ${filter.label.toLowerCase()} filter now shows all ${noun.many}.` : ''}`,
      });
    },
  });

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

  function applySearch() {
    const query = searchText.trim();
    setSearchText(query);
    setAppliedSearch(query);
    setKeptIds(NO_IDS);
  }

  function changeOwnership(value: Ownership) {
    setOwnership(value);
    setKeptIds(NO_IDS);
  }

  function changeFilter(value: string) {
    setFilterValue(value);
    setKeptIds(NO_IDS);
  }

  function toggleFavoritesOnly() {
    setFavoritesOnly((value) => !value);
    setKeptIds(NO_IDS);
  }

  /** Resets the search and every filter; keeps the order. */
  function clear() {
    setSearchText('');
    setAppliedSearch('');
    setOwnership('owned');
    setFilterValue(ALL_VALUES);
    setFavoritesOnly(false);
    setKeptIds(NO_IDS);
  }

  function toggleFavorite(item: Item) {
    if (favoritesOnly && item.favorite) {
      setKeptIds((current) => new Set(current).add(item.id));
    }
    rowActions.toggleFavorite(item);
  }

  const { total, matches: shown } = counts[ownership];
  const countNoun = `${OWNERSHIP_LABELS[ownership].toLowerCase()} ${pluralize(total)}`;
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
    shortIdById,
    search: { text: searchText, setText: setSearchText, apply: applySearch },
    ownership: {
      value: ownership,
      set: changeOwnership,
      // From an empty state: its button leaves the page, so focus moves to the filter it changed.
      show: (value: Ownership) => {
        changeOwnership(value);
        focusAfterRender(ids.ownershipFilterId);
      },
      counts,
      other: otherOwnership,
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
    showClear: isFiltered || ownership !== 'owned' || searchText !== '',
    clear,
    resultsLine,
    totalInOwnership: total,
    pending: rowActions.pending,
    toggleFavorite,
    changeOwnership: (item: Item) =>
      rowActions.changeOwnership(item, nextFocusId(item.id)),
    deletion,
    openItem: (id: string) => router.push(paths.details(id)),
    editItem: (id: string) => router.push(paths.edit(id)),
  };
}

export type GearList<Item extends GearItem = GearItem> = ReturnType<
  typeof useGearList<Item>
>;
