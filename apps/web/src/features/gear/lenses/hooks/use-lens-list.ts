import { useQuery, useQueryClient } from '@tanstack/react-query';

import {
  GEAR_NOUNS,
  compareBrandModel,
  gearColumnHelper,
  gearTitle,
  useGearList,
} from '#/features/gear/common';
import {
  ADD_LENS_ID,
  lensDetailsPath,
  lensEditPath,
  lensNameId,
  UNKNOWN_MOUNT,
  OWNERSHIP_FILTER_ID,
} from '#/features/gear/lenses/constants/lenses.constants';
import {
  compareFocalLength,
  compareMaxAperture,
  compareMount,
  mountChoices,
} from '#/features/gear/lenses/lib/lens-inventory';
import {
  type Lens,
  lensesQuery,
  lensQuery,
  useLensWrites,
} from '#/features/gear/lenses/queries';
import { mountsQuery } from '#/features/gear/mounts';

const column = gearColumnHelper<Lens>();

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
  column.accessor('ownership', {
    id: 'ownership',
    header: 'Ownership',
    sortFn: (left, right) =>
      left.original.ownership.localeCompare(right.original.ownership),
  }),
  column.display({ id: 'actions', header: 'Actions' }),
]);

export function useLensList() {
  const queryClient = useQueryClient();
  const mounts = useQuery(mountsQuery);
  return useGearList({
    result: useQuery(lensesQuery),
    columns,
    filters: [
      {
        label: 'Mount',
        param: 'mount',
        valueOf: (lens) => lens.mountId ?? UNKNOWN_MOUNT,
        options: (lenses) => mountChoices(lenses, mounts.data, UNKNOWN_MOUNT),
      },
    ],
    noun: GEAR_NOUNS.lens,
    ids: {
      nameId: lensNameId,
      ownershipFilterId: OWNERSHIP_FILTER_ID,
      addId: ADD_LENS_ID,
    },
    paths: { details: lensDetailsPath, edit: lensEditPath },
    writes: useLensWrites(),
    cacheItem: (lens) =>
      queryClient.setQueryData(lensQuery(lens.id).queryKey, lens),
  });
}

export type LensList = ReturnType<typeof useLensList>;
