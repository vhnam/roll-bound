'use client';

import { AddLabForm } from '#/features/labs/components/add-lab-form';
import { EditLabForm } from '#/features/labs/components/edit-lab-form';
import { LabList } from '#/features/labs/components/lab-list';
import {
  LabWorkspaceContext,
  type LabWorkspace,
} from '#/features/labs/hooks/use-lab-workspace';
import { catalogLabRules } from '#/features/labs/lib/lab-scope';
import {
  createCatalogLab,
  fetchCatalogLab,
  fetchCatalogLabs,
  updateCatalogLab,
} from '#/features/labs/queries/lab-catalog.apis';

const catalogPath = '/admin/labs';
const catalogEditPath = (id: string) =>
  `${catalogPath}/${encodeURIComponent(id)}/edit`;
const workspace: LabWorkspace = {
  rules: catalogLabRules,
  listPath: catalogPath,
  listTitle: 'Lab catalog',
  addLabel: 'Add catalog lab',
  visibilityNote: 'Visible to every account.',
  confirmArchive: true,
  fetchRollCounts: fetchCatalogLabs,
  queryKey: ['labs', 'admin'],
  fetchLabs: fetchCatalogLabs,
  fetchLab: fetchCatalogLab,
  createLab: createCatalogLab,
  updateLab: updateCatalogLab,
  openPath: catalogEditPath,
  editPath: catalogEditPath,
  savedPath: catalogEditPath,
};

export function LabCatalog() {
  return (
    <LabWorkspaceContext value={workspace}>
      <LabList />
    </LabWorkspaceContext>
  );
}

export function AddCatalogLabForm() {
  return (
    <LabWorkspaceContext value={workspace}>
      <AddLabForm />
    </LabWorkspaceContext>
  );
}

export function EditCatalogLabForm({ id }: { id: string }) {
  return (
    <LabWorkspaceContext value={workspace}>
      <EditLabForm id={id} />
    </LabWorkspaceContext>
  );
}
