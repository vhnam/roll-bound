import { useQuery, useQueryClient } from '@tanstack/react-query';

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

const column = gearColumnHelper<Camera>();

// The rows render their own cells; the columns give the headings and the order.
const columns = column.columns([
  column.display({ id: 'favorite', header: 'Favorite' }),
  column.accessor(gearTitle, {
    id: 'camera',
    header: 'Camera',
    sortFn: (left, right) => compareBrandModel(left.original, right.original),
  }),
  column.accessor('format', {
    id: 'format',
    header: 'Format',
    sortFn: (left, right) => compareFormat(left.original, right.original),
  }),
  column.accessor('lensType', {
    id: 'lens',
    header: 'Lens',
    sortFn: (left, right) => compareLens(left.original, right.original),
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

export function useCameraList() {
  const queryClient = useQueryClient();
  const mounts = useQuery(mountsQuery);
  return useGearList({
    result: useQuery(camerasQuery),
    columns,
    filters: [
      {
        label: 'Format',
        param: 'format',
        valueOf: (camera) => camera.format,
        options: formatChoices,
      },
      {
        label: 'Mount',
        param: 'mount',
        // A built-in lens has no mount: it shows under All only.
        valueOf: (camera) =>
          camera.builtInLens ? '' : (camera.mountId ?? UNKNOWN_MOUNT),
        options: (cameras) =>
          mountChoices(
            cameras.filter((camera) => !camera.builtInLens),
            mounts.data,
            UNKNOWN_MOUNT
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
