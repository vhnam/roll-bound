import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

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
const columnsOf = (
  translate: (
    key:
      | 'favorite'
      | 'lens'
      | 'focalLength'
      | 'maxAperture'
      | 'mount'
      | 'serialNumber'
      | 'ownership'
      | 'actions'
  ) => string
) =>
  column.columns([
    column.display({ id: 'favorite', header: translate('favorite') }),
    column.accessor(gearTitle, {
      id: 'lens',
      header: translate('lens'),
      sortFn: (left, right) => compareBrandModel(left.original, right.original),
    }),
    column.accessor('focalMinMm', {
      id: 'focalLength',
      header: translate('focalLength'),
      sortFn: (left, right) =>
        compareFocalLength(left.original, right.original),
    }),
    column.accessor('maxApertureWide', {
      id: 'maxAperture',
      header: translate('maxAperture'),
      sortFn: (left, right) =>
        compareMaxAperture(left.original, right.original),
    }),
    column.accessor('mountName', {
      id: 'mount',
      header: translate('mount'),
      sortFn: (left, right) => compareMount(left.original, right.original),
    }),
    column.display({ id: 'serialNumber', header: translate('serialNumber') }),
    column.accessor('ownership', {
      id: 'ownership',
      header: translate('ownership'),
      sortFn: (left, right) =>
        left.original.ownership.localeCompare(right.original.ownership),
    }),
    column.display({ id: 'actions', header: translate('actions') }),
  ]);

export function useLensList() {
  const queryClient = useQueryClient();
  const mounts = useQuery(mountsQuery);
  const translate = useTranslations('lenses.columns');
  const translateFilter = useTranslations('lenses.filters');
  return useGearList({
    result: useQuery(lensesQuery),
    columns: columnsOf(translate),
    filters: [
      {
        label: translateFilter('mount'),
        param: 'mount',
        valueOf: (lens) => lens.mountId ?? UNKNOWN_MOUNT,
        options: (lenses) =>
          mountChoices(
            lenses,
            mounts.data,
            UNKNOWN_MOUNT,
            translateFilter('unknownMount')
          ),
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
