import { useQuery } from '@tanstack/react-query';

import { mountsQuery } from './mounts.api';

/**
 * The mounts a gear form offers: the active ones in their set order, plus the item's
 * own mount when it has since been retired, so editing doesn't lose it.
 */
export function useActiveMounts(currentMountId: string | null = null) {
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
