import { useQuery } from '@tanstack/react-query';

import { mountsQuery } from '@/features/gear/lenses/mounts';

/**
 * The mounts a lens form offers: the active ones in their set order, plus the lens's
 * own mount when it has since been retired, so editing doesn't lose it.
 */
export function useLensMounts(currentMountId: string | null = null) {
  return useQuery({
    ...mountsQuery,
    select: (list) =>
      list
        .filter(
          (mount) => mount.status === 'active' || mount.id === currentMountId
        )
        .sort((left, right) => left.position - right.position),
  });
}
