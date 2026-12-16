'use client';

import {
  AddScannerForm,
  EditScannerForm,
} from '#/features/scanners/components/scanner-form';
import { ScannerList } from '#/features/scanners/components/scanner-list';
import {
  ScannerWorkspaceContext,
  type ScannerWorkspace,
} from '#/features/scanners/hooks/use-scanner-workspace';
import {
  createCatalogScanner,
  fetchCatalogScanner,
  fetchCatalogScanners,
  updateCatalogScanner,
} from '#/features/scanners/queries/scanner-catalog.apis';

import { catalogScopeRules } from '#/shared/lib/catalog/catalog-scope';

const workspace: ScannerWorkspace = {
  rules: catalogScopeRules,
  scope: 'public',
  listPath: '/admin/scanners',
  listTitle: 'Scanner catalog',
  addLabel: 'Add catalog scanner',
  visibilityNote: 'Visible to every account.',
  fetchReferenceCounts: fetchCatalogScanners,
  queryKey: ['scanners', 'admin'],
  fetchScanners: fetchCatalogScanners,
  fetchScanner: fetchCatalogScanner,
  createScanner: createCatalogScanner,
  updateScanner: updateCatalogScanner,
};

export function ScannerCatalog() {
  return (
    <ScannerWorkspaceContext value={workspace}>
      <ScannerList />
    </ScannerWorkspaceContext>
  );
}

export function AddCatalogScannerForm({
  returnToRoll,
}: {
  returnToRoll?: string;
}) {
  return (
    <ScannerWorkspaceContext value={workspace}>
      <AddScannerForm returnToRoll={returnToRoll} />
    </ScannerWorkspaceContext>
  );
}

export function EditCatalogScannerForm({ id }: { id: string }) {
  return (
    <ScannerWorkspaceContext value={workspace}>
      <EditScannerForm id={id} />
    </ScannerWorkspaceContext>
  );
}
