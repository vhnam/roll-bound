import { useQuery } from '@tanstack/react-query';

import { useLabWorkspace } from '#/features/labs/hooks/use-lab-workspace';

import { rollsQuery } from '#/shared/lib/rolls-query';

/** The photographer's rolls; never asked for in the catalog. */
export function useOwnRolls() {
  const { showOwnRolls } = useLabWorkspace();
  return useQuery({ ...rollsQuery, enabled: Boolean(showOwnRolls) });
}
