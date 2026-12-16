import { skipToken, useQuery } from '@tanstack/react-query';

import { useLabWorkspace } from '#/features/labs/hooks/use-lab-workspace';

/** The photographer's rolls; never asked for in the catalog. */
export function useOwnRolls() {
  const { fetchRolls } = useLabWorkspace();
  return useQuery({
    queryKey: ['film-rolls'],
    queryFn: fetchRolls ? ({ signal }) => fetchRolls(signal) : skipToken,
  });
}
