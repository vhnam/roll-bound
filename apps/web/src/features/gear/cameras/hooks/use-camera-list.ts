import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import {
  ADD_CAMERA_ID,
  cameraDetailsPath,
  cameraEditPath,
  cameraNameId,
  OWNERSHIP_FILTER_ID,
} from '#/features/gear/cameras/constants/cameras.constants';
import {
  cameraInventoryFields,
  compareFormat,
  compareLens,
  formatChoices,
} from '#/features/gear/cameras/lib/camera-inventory';
import {
  type Camera,
  camerasQuery,
  cameraQuery,
  useCameraWrites,
} from '#/features/gear/cameras/queries';
import {
  GEAR_NOUNS,
  compareBrandModel,
  gearColumnHelper,
  gearTitle,
  useGearList,
} from '#/features/gear/common';
import { UNKNOWN_MOUNT } from '#/features/gear/lenses/constants/lenses.constants';
import { mountChoices } from '#/features/gear/lenses/lib/lens-inventory';
import { mountsQuery } from '#/features/gear/mounts';

import { useFilmFormatLabels } from '#/shared/hooks/use-film-format-labels';

const column = gearColumnHelper<Camera>();

// The rows render their own cells; the columns give the headings and the order.
const columnsOf = (
  translate: (
    key:
      | 'favorite'
      | 'camera'
      | 'format'
      | 'lens'
      | 'serialNumber'
      | 'ownership'
      | 'actions'
  ) => string
) =>
  column.columns([
    column.display({ id: 'favorite', header: translate('favorite') }),
    column.accessor(gearTitle, {
      id: 'camera',
      header: translate('camera'),
      sortFn: (left, right) => compareBrandModel(left.original, right.original),
    }),
    column.accessor('format', {
      id: 'format',
      header: translate('format'),
      sortFn: (left, right) => compareFormat(left.original, right.original),
    }),
    column.accessor('lensType', {
      id: 'lens',
      header: translate('lens'),
      sortFn: (left, right) => compareLens(left.original, right.original),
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

export function useCameraList() {
  const queryClient = useQueryClient();
  const mounts = useQuery(mountsQuery);
  const translate = useTranslations('cameras.columns');
  const translateFilter = useTranslations('cameras.filters');
  const formats = useFilmFormatLabels();
  return useGearList({
    result: useQuery(camerasQuery),
    columns: columnsOf(translate),
    filters: [
      {
        label: translateFilter('format'),
        param: 'format',
        valueOf: (camera) => camera.format,
        options: (cameras) => formatChoices(cameras, formats),
      },
      {
        label: translateFilter('mount'),
        param: 'mount',
        // A built-in lens has no mount: it shows under All only.
        valueOf: (camera) =>
          camera.builtInLens ? '' : (camera.mountId ?? UNKNOWN_MOUNT),
        options: (cameras) =>
          mountChoices(
            cameras.filter((camera) => !camera.builtInLens),
            mounts.data,
            UNKNOWN_MOUNT,
            translateFilter('unknownMount')
          ),
      },
    ],
    noun: GEAR_NOUNS.camera,
    ids: {
      nameId: cameraNameId,
      ownershipFilterId: OWNERSHIP_FILTER_ID,
      addId: ADD_CAMERA_ID,
    },
    paths: { details: cameraDetailsPath, edit: cameraEditPath },
    writes: useCameraWrites(),
    cacheItem: (camera) =>
      queryClient.setQueryData(cameraQuery(camera.id).queryKey, camera),
    inventoryFields: cameraInventoryFields,
  });
}

export type CameraList = ReturnType<typeof useCameraList>;
