import { useQueryClient } from '@tanstack/react-query';

import type { Scanner } from '@roll-bound/contracts';

import {
  useScannerWorkspace,
  workspaceScannerQuery,
} from '#/features/scanners/hooks/use-scanner-workspace';

import { useCatalogStatus } from '#/shared/hooks/use-catalog-status';

export function useScannerStatus({
  fadeRestored = false,
}: { fadeRestored?: boolean } = {}) {
  const queryClient = useQueryClient();
  const workspace = useScannerWorkspace();
  return useCatalogStatus<Scanner>({
    noun: 'scanner',
    queryKey: workspace.queryKey,
    confirmArchive: workspace.admin,
    fadeRestored,
    update: (scanner, status) =>
      workspace.updateScanner({
        id: scanner.id,
        name: scanner.name,
        description: scanner.description,
        status,
        expectedVersion: scanner.version,
      }),
    read: (id) => queryClient.fetchQuery(workspaceScannerQuery(workspace, id)),
  });
}
