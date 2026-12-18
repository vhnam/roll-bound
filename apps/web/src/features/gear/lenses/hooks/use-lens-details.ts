import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';

import { toast } from '@roll-bound/ui/components/toast';

import {
  gearTitle,
  useDeleteGear,
  useGearRowActions,
} from '#/features/gear/common';
import {
  LENSES_PATH,
  lensNameId,
} from '#/features/gear/lenses/constants/lenses.constants';
import {
  type Lens,
  lensQuery,
  useLensWrites,
} from '#/features/gear/lenses/queries';

import { useListMessage } from '#/shared/hooks/use-list-message';
import { isNotFound } from '#/shared/lib/api-client';

/** The Lens details screen: one lens, its star, and its ownership and delete actions. */
export function useLensDetails(id: string) {
  const router = useRouter();
  const translate = useTranslations('lenses.details');
  const query = useQuery(lensQuery(id));
  const messages = useListMessage();
  const writes = useLensWrites();

  // The lens stays on screen after an action, so focus has nowhere to move.
  const actions = useGearRowActions({
    writes,
    messages,
    focusAfterRender: () => undefined,
    nameId: lensNameId,
    ownershipFilterId: '',
  });
  const deletion = useDeleteGear({
    writes,
    noun: 'lens',
    onDeleted: (lens) => {
      // In the app's toast, not this screen's messages: it outlives the screen.
      toast.add({
        title: translate('deleted', { title: gearTitle(lens) }),
        type: 'success',
      });
      router.replace(LENSES_PATH);
    },
  });

  // A failed refetch keeps the last data: after a delete the lens stays on screen
  // until the list opens.
  const lens = query.data;
  return {
    lens,
    status: lens
      ? 'ready'
      : query.isPending
        ? 'loading'
        : isNotFound(query.error)
          ? 'notFound'
          : 'error',
    isRetrying: query.isRefetching,
    retry: () => void query.refetch(),
    pending: lens ? actions.pending.get(lens.id) : undefined,
    toggleFavorite: (current: Lens) => actions.toggleFavorite(current),
    changeOwnership: (current: Lens) => actions.changeOwnership(current, null),
    deletion,
  } as const;
}
