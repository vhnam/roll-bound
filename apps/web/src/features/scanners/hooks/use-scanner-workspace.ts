import { useTranslations } from 'next-intl';
import { createContext, useContext } from 'react';

import type { AdminScanner, Scanner } from '@roll-bound/contracts';

import {
  createScanner,
  fetchScanner,
  fetchScanners,
  updateScanner,
} from '#/features/scanners/queries/scanners.apis';

import { catalogItemQuery } from '#/shared/lib/catalog/catalog-queries';
import {
  type CatalogScopeRules,
  personalScopeRules,
} from '#/shared/lib/catalog/catalog-scope';

/**
 * What differs between the personal scanner screens and the admin catalog,
 * which wraps the same list and forms in its own workspace.
 */
export type ScannerWorkspace = {
  rules: CatalogScopeRules;
  scope: Scanner['scope'];
  listPath: string;
  /** Archiving asks first, and shows what references the scanner. */
  fetchReferenceCounts?: (signal?: AbortSignal) => Promise<AdminScanner[]>;
  queryKey: readonly string[];
  fetchScanners: (signal?: AbortSignal) => Promise<Scanner[]>;
  fetchScanner: typeof fetchScanner;
  createScanner: typeof createScanner;
  updateScanner: typeof updateScanner;
};

const personal: ScannerWorkspace = {
  rules: personalScopeRules,
  scope: 'personal',
  listPath: '/film/scanners',
  queryKey: ['scanners'],
  fetchScanners,
  fetchScanner,
  createScanner,
  updateScanner,
};

export const ScannerWorkspaceContext = createContext(personal);

export const useScannerWorkspace = () => useContext(ScannerWorkspaceContext);

/** The workspace's own wording: the list title, the add action, and whether the catalog's visibility note shows. */
export function useScannerText() {
  const translate = useTranslations('scanners');
  const isCatalog = useScannerWorkspace().scope === 'public';
  return {
    listTitle: translate(isCatalog ? 'catalogTitle' : 'title'),
    addLabel: translate(isCatalog ? 'catalogAdd' : 'add'),
    visibilityNote: isCatalog ? translate('catalogVisibility') : null,
  };
}

export const workspaceScannerQuery = (
  workspace: ScannerWorkspace,
  id: string
) => catalogItemQuery(workspace.queryKey, id, workspace.fetchScanner);
