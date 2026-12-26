import type { QueryClient } from '@tanstack/react-query';

import { rollsQuery } from '#/shared/lib/rolls-query';

/**
 * The roll list to drop deleted rolls by, before a save. The cached list may
 * miss a newly added roll, so an ID it lacks is checked against a fresh read.
 * Undefined keeps every ID: the api then refuses any that is gone.
 */
export async function readKnownRollIds(
  queryClient: QueryClient,
  ids: string[]
): Promise<ReadonlySet<string> | undefined> {
  const cached = queryClient.getQueryData<{ id: string }[]>(
    rollsQuery.queryKey
  );
  if (ids.every((id) => cached?.some((roll) => roll.id === id)))
    return undefined;
  try {
    const rolls = await queryClient.fetchQuery({
      ...rollsQuery,
      staleTime: 0,
      retry: false,
    });
    return new Set(rolls.map((roll) => roll.id));
  } catch {
    return undefined;
  }
}
