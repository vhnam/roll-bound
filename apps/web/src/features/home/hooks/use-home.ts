import { useQuery } from '@tanstack/react-query';

import { rollsQuery } from '#/shared/lib/rolls-query';

/** The same read as the inventory, so its refreshes reach Home too. */
export function useHome() {
  return useQuery(rollsQuery);
}
