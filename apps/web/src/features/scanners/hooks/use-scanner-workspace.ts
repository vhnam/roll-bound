import {
  createScanner,
  fetchScanner,
  updateScanner,
} from '#/features/scanners/queries/scanners.apis';

import { catalogItemQuery } from '#/shared/lib/catalog/catalog-queries';

const workspace = {
  createScanner,
  updateScanner,
  queryKey: ['scanners'],
  rules: {
    scope: 'personal' as const,
    canEdit: (scanner: { scope: string }) => scanner.scope === 'personal',
  },
  listPath: '/film/scanners',
  addLabel: 'Add scanner',
  savedPath: (_id: string) => '/film/scanners',
};
export const useScannerWorkspace = () => workspace;
export const workspaceScannerQuery = (
  _workspace: typeof workspace,
  id: string
) => catalogItemQuery(workspace.queryKey, id, fetchScanner);
