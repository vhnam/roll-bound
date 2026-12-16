'use client';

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
  listTitle: string;
  addLabel: string;
  visibilityNote?: string;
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
  listTitle: 'Labs',
  addLabel: 'Add lab',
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

export const workspaceLabsQuery = (workspace: LabWorkspace) =>
  catalogListQuery(workspace.queryKey, workspace.fetchLabs);

export const workspaceLabQuery = (workspace: LabWorkspace, id: string) =>
  catalogItemQuery(workspace.queryKey, id, workspace.fetchLab);
