import { useQuery } from '@tanstack/react-query';
import {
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

import {
  compareBrandModel,
  gearTitle,
  matchesSearch,
  shortIds,
} from '@/features/gear/common';
import { type Ownership, OWNERSHIP_LABELS } from '@/features/gear/common';
import {
  ADD_LENS_ID,
  ALL_MOUNTS,
  lensDetailsPath,
  lensEditPath,
  lensNameId,
  OTHER_MOUNT,
  OWNERSHIP_FILTER_ID,
} from '@/features/gear/lenses/constants/lenses.constants';
import { useDeleteLens } from '@/features/gear/lenses/hooks/use-delete-lens';
import { useLensRowActions } from '@/features/gear/lenses/hooks/use-lens-row-actions';
import {
  compareFocalLength,
  compareMaxAperture,
  compareMount,
  mountChoices,
} from '@/features/gear/lenses/lib/lens-inventory';
import { mountsQuery } from '@/features/gear/lenses/mounts';
import { type Lens, lensesQuery } from '@/features/gear/lenses/queries';
import { useListMessage } from '@/shared/hooks/use-list-message';

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
});
const column = createColumnHelper<typeof features, Lens>();

// The rows render their own cells; the columns give the headings and the order.
const columns = column.columns([
  column.display({ id: 'favorite', header: 'Favorite' }),
  column.accessor(gearTitle, {
    id: 'lens',
    header: 'Lens',
    sortFn: (left, right) => compareBrandModel(left.original, right.original),
  }),
  column.accessor('focalMinMm', {
    id: 'focalLength',
    header: 'Focal length',
    sortFn: (left, right) => compareFocalLength(left.original, right.original),
  }),
  column.accessor('maxApertureWide', {
    id: 'maxAperture',
    header: 'Max aperture',
    sortFn: (left, right) => compareMaxAperture(left.original, right.original),
  }),
  column.accessor('mountName', {
    id: 'mount',
    header: 'Mount',
    sortFn: (left, right) => compareMount(left.original, right.original),
  }),
  column.display({ id: 'serialNumber', header: 'Serial number' }),
  column.display({ id: 'actions', header: 'Actions' }),
]);

const NO_LENSES: Lens[] = [];
const NO_IDS: ReadonlySet<string> = new Set();
const pluralize = (count: number) => (count === 1 ? 'lens' : 'lenses');

export function useLensList() {
  const router = useRouter();
  const lensesResult = useQuery(lensesQuery);
  const mountsResult = useQuery(mountsQuery);
  const lenses = lensesResult.data ?? NO_LENSES;

  const [searchText, setSearchText] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [ownership, setOwnership] = useState<Ownership>('owned');
  const [mountFilter, setMountFilter] = useState(ALL_MOUNTS);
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
  const rowActions = useLensRowActions({
    messages,
    focusAfterRender,
    nameId: lensNameId,
    ownershipFilterId: OWNERSHIP_FILTER_ID,
  });

  const mountOptions = useMemo(
    () => mountChoices(lenses, mountsResult.data, OTHER_MOUNT),
    [lenses, mountsResult.data]
  );
  const showMountFilter = mountOptions.length >= 2;
  // A mount no lens has any more (after a deletion or a reload) counts as All.
  const isMountPresent = mountOptions.some(
    (option) => option.value === mountFilter
  );
  const effectiveMount =
    showMountFilter && isMountPresent ? mountFilter : ALL_MOUNTS;
  const shortIdById = useMemo(() => shortIds(lenses), [lenses]);

  const isFiltered =
    appliedSearch !== '' || effectiveMount !== ALL_MOUNTS || favoritesOnly;
  const matches = (lens: Lens) =>
    matchesSearch(lens, appliedSearch) &&
    (effectiveMount === ALL_MOUNTS ||
      (lens.mountId ?? OTHER_MOUNT) === effectiveMount) &&
    (!favoritesOnly || lens.favorite || keptIds.has(lens.id));

  const counts = {
    owned: { total: 0, matches: 0 },
    previouslyOwned: { total: 0, matches: 0 },
  };
  for (const lens of lenses) {
    counts[lens.ownership].total += 1;
    if (matches(lens)) counts[lens.ownership].matches += 1;
  }
  const rows = lenses.filter(
    (lens) => lens.ownership === ownership && matches(lens)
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
    getRowId: (lens) => lens.id,
    state: { sorting },
    onSortingChange,
    enableSortingRemoval: false,
    enableMultiSort: false,
    sortDescFirst: false,
  });
  const sortedRows = table.getRowModel().rows.map((row) => row.original);

  const deletion = useDeleteLens({
    onDeleted: (lens) => {
      const nextId = nextFocusId(lens.id);
      focusAfterRender(nextId ? lensNameId(nextId) : ADD_LENS_ID);
      // Was the deleted lens the last one with the chosen mount?
      const leftMount =
        mountFilter !== ALL_MOUNTS &&
        (lens.mountId ?? OTHER_MOUNT) === mountFilter &&
        !lenses.some(
          (item) =>
            item.id !== lens.id && (item.mountId ?? OTHER_MOUNT) === mountFilter
        );
      if (leftMount) setMountFilter(ALL_MOUNTS);
      messages.show({
        title: `${gearTitle(lens)} was deleted${leftMount ? '. The mount filter now shows all lenses.' : ''}`,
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
    const index = sortedRows.findIndex((lens) => lens.id === id);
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

  function changeMount(value: string) {
    setMountFilter(value);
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
    setMountFilter(ALL_MOUNTS);
    setFavoritesOnly(false);
    setKeptIds(NO_IDS);
  }

  function toggleFavorite(lens: Lens) {
    if (favoritesOnly && lens.favorite) {
      setKeptIds((ids) => new Set(ids).add(lens.id));
    }
    rowActions.toggleFavorite(lens);
  }

  const { total, matches: shown } = counts[ownership];
  const noun = `${OWNERSHIP_LABELS[ownership].toLowerCase()} ${pluralize(total)}`;
  const resultsLine =
    (isFiltered ? `${shown} of ${total} ${noun}` : `${total} ${noun}`) +
    (appliedSearch ? ` for “${appliedSearch}”` : '');

  return {
    status: lensesResult.isPending
      ? 'loading'
      : lensesResult.isError
        ? 'error'
        : 'ready',
    retry: () => void lensesResult.refetch(),
    isRetrying: lensesResult.isFetching,
    hasGear: lenses.length > 0,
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
        focusAfterRender(OWNERSHIP_FILTER_ID);
      },
      counts,
      other: otherOwnership,
    },
    mount: {
      isVisible: showMountFilter,
      value: effectiveMount,
      set: changeMount,
      options: mountOptions,
    },
    favoritesOnly: { value: favoritesOnly, toggle: toggleFavoritesOnly },
    isFiltered,
    showClear: isFiltered || ownership !== 'owned' || searchText !== '',
    clear,
    resultsLine,
    totalInOwnership: total,
    pending: rowActions.pending,
    toggleFavorite,
    changeOwnership: (lens: Lens) =>
      rowActions.changeOwnership(lens, nextFocusId(lens.id)),
    deletion,
    openLens: (id: string) => router.push(lensDetailsPath(id)),
    editLens: (id: string) => router.push(lensEditPath(id)),
  };
}

export type LensList = ReturnType<typeof useLensList>;
