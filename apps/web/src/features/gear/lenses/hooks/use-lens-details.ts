import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { gearTitle } from '@/features/gear/common';
import {
  LENSES_PATH,
  lensNameId,
} from '@/features/gear/lenses/constants/lenses.constants';
import { useDeleteLens } from '@/features/gear/lenses/hooks/use-delete-lens';
import { useLensRowActions } from '@/features/gear/lenses/hooks/use-lens-row-actions';
import { type Lens, lensQuery } from '@/features/gear/lenses/queries';
import { useListMessage } from '@/shared/hooks/use-list-message';
import { isNotFound } from '@/shared/lib/api-client';
import { toast } from '@roll-bound/ui/components/toast';

/** The Lens details screen: one lens, its star, and its ownership and delete actions. */
export function useLensDetails(id: string) {
  const router = useRouter();
  const query = useQuery(lensQuery(id));
  const messages = useListMessage();
  // The lens stays on screen after an action, so focus has nowhere to move.
  const actions = useLensRowActions({
    messages,
    focusAfterRender: () => undefined,
    nameId: lensNameId,
    ownershipFilterId: '',
  });
  const deletion = useDeleteLens({
    onDeleted: (lens) => {
      // In the app's toast, not this screen's messages: it outlives the screen.
      toast.add({ title: `${gearTitle(lens)} was deleted.`, type: 'success' });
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
