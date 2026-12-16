import { useQueryClient } from '@tanstack/react-query';

import type { Scanner } from '@roll-bound/contracts';

import {
  fetchScanner,
  updateScanner,
} from '#/features/scanners/queries/scanners.apis';

import { useCatalogStatus } from '#/shared/hooks/use-catalog-status';

export function useScannerStatus({
  fadeRestored = false,
}: { fadeRestored?: boolean } = {}) {
  const queryClient = useQueryClient();
  return useCatalogStatus<Scanner>({
    noun: 'scanner',
    queryKey: ['scanners'],
    fadeRestored,
    update: (scanner, status) =>
      updateScanner({
        id: scanner.id,
        name: scanner.name,
        description: scanner.description,
        status,
        expectedVersion: scanner.version,
      }),
    read: (id) =>
      queryClient.fetchQuery({
        queryKey: ['scanners', id],
        queryFn: ({ signal }) => fetchScanner(id, signal),
        staleTime: 0,
      }),
  });
}
