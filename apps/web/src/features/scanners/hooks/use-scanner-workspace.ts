import { usePathname } from 'next/navigation';

import {
  createScanner,
  fetchScanner,
  updateScanner,
  createCatalogScanner,
  fetchCatalogScanner,
  updateCatalogScanner,
} from '#/features/scanners/queries/scanners.apis';

import { catalogItemQuery } from '#/shared/lib/catalog/catalog-queries';

const personal = {
  createScanner,
  updateScanner,
  fetchScanner,
  queryKey: ['scanners'],
  rules: {
    scope: 'personal' as 'personal' | 'public',
    canEdit: (scanner: { scope: string }) => scanner.scope === 'personal',
  },
  listPath: '/film/scanners',
  addLabel: 'Add scanner',
  savedPath: (_id: string) => '/film/scanners',
  admin: false,
};
const catalog: typeof personal = {
  createScanner: createCatalogScanner,
  updateScanner: updateCatalogScanner,
  fetchScanner: fetchCatalogScanner,
  queryKey: ['scanners', 'admin'],
  rules: { scope: 'public', canEdit: (scanner) => scanner.scope === 'public' },
  listPath: '/admin/scanners',
  addLabel: 'Add catalog scanner',
  savedPath: (_id) => '/admin/scanners',
  admin: true,
};
export const useScannerWorkspace = () =>
  usePathname().startsWith('/admin/') ? catalog : personal;
export const workspaceScannerQuery = (workspace: typeof personal, id: string) =>
  catalogItemQuery(workspace.queryKey, id, workspace.fetchScanner);
