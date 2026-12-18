import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';

import { toast } from '@roll-bound/ui/components/toast';

import {
  CAMERAS_PATH,
  cameraNameId,
} from '#/features/gear/cameras/constants/cameras.constants';
import {
  type Camera,
  cameraQuery,
  useCameraWrites,
} from '#/features/gear/cameras/queries';
import {
  gearTitle,
  useDeleteGear,
  useGearRowActions,
} from '#/features/gear/common';

import { useListMessage } from '#/shared/hooks/use-list-message';
import { isNotFound } from '#/shared/lib/api-client';

/** The Camera details screen: one camera, its star, and its ownership and delete actions. */
export function useCameraDetails(id: string) {
  const router = useRouter();
  const translate = useTranslations('cameras.details');
  const query = useQuery(cameraQuery(id));
  const messages = useListMessage();
  const writes = useCameraWrites();

  // The camera stays on screen after an action, so focus has nowhere to move.
  const actions = useGearRowActions({
    writes,
    messages,
    focusAfterRender: () => undefined,
    nameId: cameraNameId,
    ownershipFilterId: '',
  });
  const deletion = useDeleteGear({
    writes,
    noun: 'camera',
    onDeleted: (camera) => {
      // In the app's toast, not this screen's messages: it outlives the screen.
      toast.add({
        title: translate('deleted', { title: gearTitle(camera) }),
        type: 'success',
      });
      router.replace(CAMERAS_PATH);
    },
  });

  // A failed refetch keeps the last data: after a delete the camera stays on screen
  // until the list opens.
  const camera = query.data;
  return {
    camera,
    status: camera
      ? 'ready'
      : query.isPending
        ? 'loading'
        : isNotFound(query.error)
          ? 'notFound'
          : 'error',
    isRetrying: query.isRefetching,
    retry: () => void query.refetch(),
    pending: camera ? actions.pending.get(camera.id) : undefined,
    toggleFavorite: (current: Camera) => actions.toggleFavorite(current),
    changeOwnership: (current: Camera) =>
      actions.changeOwnership(current, null),
    deletion,
  } as const;
}
