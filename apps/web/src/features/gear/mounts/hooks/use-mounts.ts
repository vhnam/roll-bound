import { useQuery } from '@tanstack/react-query';

import { mountsQuery } from '#/features/gear/mounts/queries';

/** The mounts a gear form offers: every mount, by name. Each form load asks again, so a removed mount drops out. */
export function useMounts() {
  return useQuery(mountsQuery);
}
