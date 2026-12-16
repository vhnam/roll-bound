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
  listTitle: string;
  addLabel: string;
  visibilityNote?: string;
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
  listTitle: 'Scanners',
  addLabel: 'Add scanner',
  queryKey: ['scanners'],
  fetchScanners,
  fetchScanner,
  createScanner,
  updateScanner,
};

export const ScannerWorkspaceContext = createContext(personal);

export const useScannerWorkspace = () => useContext(ScannerWorkspaceContext);

export const workspaceScannerQuery = (
  workspace: ScannerWorkspace,
  id: string
) => catalogItemQuery(workspace.queryKey, id, workspace.fetchScanner);
