'use client';

import { useTranslations } from 'next-intl';
import { createContext, useContext } from 'react';

import type { AdminLab } from '@roll-bound/contracts';

import {
  LABS_PATH,
  labEditPath,
  labPath,
} from '#/features/labs/constants/labs.constants';
import type { ListedLab } from '#/features/labs/lib/lab-inventory';
import {
  type LabScopeRules,
  personalLabRules,
} from '#/features/labs/lib/lab-scope';
import {
  createLab,
  fetchLab,
  fetchLabs,
  fetchOwnRolls,
  updateLab,
} from '#/features/labs/queries/labs.apis';

import {
  catalogItemQuery,
  catalogListQuery,
} from '#/shared/lib/catalog/catalog-queries';

/**
 * What differs between the personal lab screens and the admin catalog, which
 * wraps the same list and forms in its own workspace.
 */
export type LabWorkspace = {
  rules: LabScopeRules;
  listPath: string;
  /** Archiving asks first, and shows how many rolls use the lab. */
  confirmArchive?: boolean;
  fetchRollCounts?: (signal?: AbortSignal) => Promise<AdminLab[]>;
  /** The caller's own rolls, to count and list those that name a lab. */
  fetchRolls?: typeof fetchOwnRolls;
  queryKey: readonly string[];
  fetchLabs: (signal?: AbortSignal) => Promise<ListedLab[]>;
  fetchLab: (id: string, signal?: AbortSignal) => Promise<ListedLab>;
  createLab: typeof createLab;
  updateLab: typeof updateLab;
  /** Where a row in the list leads. */
  openPath: (id: string) => string;
  editPath: (id: string) => string;
  /** Where Add lab and Save changes lead. */
  savedPath: (id: string) => string;
};

/** The photographer's own labs: the default workspace and the lab choice's. */
export const personalLabWorkspace: LabWorkspace = {
  rules: personalLabRules,
  listPath: LABS_PATH,
  queryKey: ['labs'],
  fetchLabs,
  fetchLab,
  createLab,
  updateLab,
  fetchRolls: fetchOwnRolls,
  openPath: labPath,
  editPath: labEditPath,
  savedPath: labPath,
};

export const LabWorkspaceContext = createContext(personalLabWorkspace);

export const useLabWorkspace = () => useContext(LabWorkspaceContext);

/** The workspace's own wording: the list title, the add action, and whether the catalog's visibility note shows. */
export function useLabText() {
  const translate = useTranslations('labs');
  const isCatalog = useLabWorkspace().rules.scope === 'public';
  return {
    listTitle: translate(isCatalog ? 'catalogTitle' : 'title'),
    addLabel: translate(isCatalog ? 'catalogAdd' : 'add'),
    visibilityNote: isCatalog ? translate('catalogVisibility') : null,
    emptyDescription: translate(isCatalog ? 'emptyCatalog' : 'emptyPersonal'),
  };
}

export const workspaceLabsQuery = (workspace: LabWorkspace) =>
  catalogListQuery(workspace.queryKey, workspace.fetchLabs);

export const workspaceLabQuery = (workspace: LabWorkspace, id: string) =>
  catalogItemQuery(workspace.queryKey, id, workspace.fetchLab);
