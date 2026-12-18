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
import { useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

import {
  type GearNoun,
  type Ownership,
} from '#/features/gear/common/constants/gear.constants';
import { useGearLabels } from '#/features/gear/common/hooks/use-gear-labels';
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

import { useSignInAction } from '#/shared/components/auth/sign-in-link';
import { useListMessage } from '#/shared/hooks/use-list-message';
import { rememberListQuery } from '#/shared/lib/list/list-query';
import {
  type ListReturn,
  rememberReturn,
  takeListHeadingFocus,
  takeReturn,
} from '#/shared/lib/list/list-return';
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
  /** The filters after Ownership: Format and Mount for cameras, Mount for lenses. */
  filters: {
    label: string;
    /** Its query parameter: "mount" or "format". */
    param: string;
    /** The filter value of an item. */
    valueOf: (item: Item) => string;
    /** Only values some item has, in their set order. */
    options: (items: Item[]) => FilterOption[];
  }[];
  noun: GearNoun;
  ids: {
    nameId: (id: string) => string;
    ownershipFilterId: string;
    addId: string;
  };
  paths: { details: (id: string) => string; edit: (id: string) => string };
  writes: GearWrites<Item>;
  /** Seeds the item's detail query before opening its address. */
  cacheItem?: (item: Item) => void;
  /** What search and short IDs read; a camera adds its built-in lens's serial number. */
  inventoryFields?: (item: Item) => OwnedGear;
};

const NO_IDS: ReadonlySet<string> = new Set();

const without = (values: Record<string, string>, keys: string[]) =>
  Object.fromEntries(
    Object.entries(values).filter(([key]) => !keys.includes(key))
  );

/** A camera or lens list: search, filters, order, the star, row actions and delete. */
export function useGearList<Item extends GearItem>({
  result,
  columns,
  filters,
  noun,
  ids,
  paths,
  writes,
  cacheItem,
  inventoryFields = (item) => item,
}: GearListConfig<Item>) {
  const router = useRouter();
  const translate = useTranslations('gear.list');
  const labels = useGearLabels();
  const signInAction = useSignInAction();
  const items = useMemo(() => result.data ?? [], [result.data]);

  // The applied search, filters and order live in the query string, so Back, a reload and a link keep them.
  const viewParams = {
    filterParams: filters.map((filter) => filter.param),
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
    filterValues,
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

  const activeFilters = filters.map((filter) => {
    const options = filter.options(items);
    const isVisible = options.length >= 2;
    const chosen = filterValues[filter.param] ?? ALL_VALUES;
    // A value no item has any more (after a deletion or a reload) counts as All.
    const isPresent = options.some((option) => option.value === chosen);
    return {
      ...filter,
      options,
      isVisible,
      value: isVisible && isPresent ? chosen : ALL_VALUES,
    };
  });
  const shortIdById = shortIds(items.map(inventoryFields));

  const isFiltered =
    appliedSearch !== '' ||
    activeFilters.some((filter) => filter.value !== ALL_VALUES) ||
    favoritesOnly;
  const matches = (item: Item) =>
    matchesSearch(inventoryFields(item), appliedSearch) &&
    activeFilters.every(
      (filter) =>
        filter.value === ALL_VALUES || filter.valueOf(item) === filter.value
    ) &&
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
    onRead: () => void result.refetch(),
    onSessionEnded: (item) =>
      messages.show({
        title: translate('deleteSessionEnded', { title: gearTitle(item) }),
        type: 'error',
        action: signInAction,
      }),
    onDeleted: (item) => {
      const nextId = nextFocusId(item.id);
      focusAfterRender(nextId ? ids.nameId(nextId) : ids.addId);
      // Filters whose chosen value only the deleted item had.
      const left = filters.filter((filter) => {
        const chosen = filterValues[filter.param];
        return (
          chosen === filter.valueOf(item) &&
          !items.some(
            (other) => other.id !== item.id && filter.valueOf(other) === chosen
          )
        );
      });
      if (left.length > 0) {
        changeView({
          filterValues: without(
            filterValues,
            left.map((filter) => filter.param)
          ),
        });
      }
      messages.show({
        title: [
          translate('deleted', { title: gearTitle(item) }),
          ...left.map((filter) =>
            translate('filterReset', {
              label: filter.label.toLocaleLowerCase(),
              type: noun.one,
            })
          ),
        ].join(' '),
      });
    },
  });

  const rowActions = useGearRowActions({
    writes,
    messages,
    focusAfterRender,
    nameId: ids.nameId,
    ownershipFilterId: ids.ownershipFilterId,
    onRead: () => void result.refetch(),
    wasDeleteUnconfirmed: deletion.wasUnconfirmed,
  });

  // For the breadcrumb on this list's item screens.
  const viewQuery = writeListView(view);
  useEffect(() => {
    rememberListQuery(window.location.pathname, viewQuery);
  }, [viewQuery]);

  // Where the photographer left from: undefined until looked up, null once applied.
  const arrival = useRef<ListReturn | null>(undefined);
  const searchParams = useSearchParams();

  // No dependencies: it waits for the items, then for the view and page to follow.
  // Each setState below is guarded, so it cannot loop.
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (result.isPending) return;
    // The address has changed and this render has not caught up.
    const address = new URLSearchParams(window.location.search).toString();
    if (searchParams.toString() !== address) return;
    if (takeListHeadingFocus(window.location.pathname)) {
      document.querySelector<HTMLElement>('main h1')?.focus();
    }
    if (arrival.current === null) return;
    const isFirst = arrival.current === undefined;
    if (isFirst) arrival.current = takeReturn(window.location.pathname);
    const back = arrival.current;
    if (!back) {
      arrival.current = null;
      return;
    }
    if (back.itemId === null) {
      window.scrollTo(0, back.scrollY);
      arrival.current = null;
      return;
    }
    const item = items.find((other) => other.id === back.itemId);
    if (!item) {
      if (!result.isFetching) arrival.current = null;
      return;
    }
    // A new item: show it, whatever was filtered before (spec: moving between the list and a form).
    if (back.isNew && (isFiltered || ownership !== item.ownership)) {
      setSearchText('');
      changeView({
        search: '',
        ownership: item.ownership,
        filterValues: {},
        favoritesOnly: false,
      });
      return;
    }
    const index = sortedRows.findIndex((other) => other.id === item.id);
    if (index < 0) {
      messages.show({
        title:
          ownership !== ALL_VALUES && ownership !== item.ownership
            ? translate('nowUnder', {
                title: gearTitle(item),
                list: labels.ownership[item.ownership],
              })
            : translate('noLongerMatches', { title: gearTitle(item) }),
      });
    } else {
      const itemPage = Math.floor(index / pageSize) + 1;
      if (itemPage !== paging.page) {
        changeView({ page: itemPage });
        return;
      }
      if (!back.isNew) window.scrollTo(0, back.scrollY);
      const target = document.getElementById(ids.nameId(item.id));
      requestAnimationFrame(() =>
        target?.focus({ preventScroll: !back.isNew })
      );
    }
    arrival.current = null;
  });

  /** Before leaving for an item's screens. */
  function remember(itemId: string) {
    rememberReturn({
      path: window.location.pathname,
      itemId,
      scrollY: window.scrollY,
      isNew: false,
    });
  }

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
    const query = writeListView({ ...current, page: 1, ...change });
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

  function changeFilter(param: string, value: string) {
    changeView({
      filterValues:
        value === ALL_VALUES
          ? without(filterValues, [param])
          : { ...filterValues, [param]: value },
    });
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
      filterValues: {},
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
  const countNoun = translate('countOf', {
    ownership,
    noun: translate(`nouns.${noun.one}`, { count: total }),
  });
  const resultsLine =
    translate(isFiltered ? 'resultsFiltered' : 'results', {
      shown,
      total,
      noun: countNoun,
    }) +
    (appliedSearch ? translate('resultsFor', { search: appliedSearch }) : '');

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
    filters: activeFilters.map(
      ({ label, param, value, options, isVisible }) => ({
        label,
        value,
        options,
        isVisible,
        set: (next: string) => changeFilter(param, next),
      })
    ),
    favoritesOnly: { value: favoritesOnly, toggle: toggleFavoritesOnly },
    isFiltered,
    showClear: isFiltered || ownership !== ALL_VALUES || searchText !== '',
    clear,
    resultsLine,
    totalInOwnership: total,
    pending: rowActions.pending,
    /** What is still unanswered for a row. */
    rowNote: (item: Item) => deletion.rowNote(item) ?? rowActions.rowNote(item),
    toggleFavorite,
    // Under All the row stays, so its name keeps focus.
    changeOwnership: (item: Item) =>
      rowActions.changeOwnership(
        item,
        ownership === ALL_VALUES ? item.id : nextFocusId(item.id)
      ),
    deletion,
    remember,
    openItem: (id: string) => {
      remember(id);
      const item = items.find((candidate) => candidate.id === id);
      if (item) cacheItem?.(item);
      router.push(paths.details(id));
    },
    editItem: (id: string) => {
      remember(id);
      const item = items.find((candidate) => candidate.id === id);
      if (item) cacheItem?.(item);
      router.push(paths.edit(id));
    },
  };
}

export type GearList<Item extends GearItem = GearItem> = ReturnType<
  typeof useGearList<Item>
>;
