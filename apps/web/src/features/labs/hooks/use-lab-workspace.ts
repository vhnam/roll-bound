import { queryOptions } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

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
  updateLab,
} from '#/features/labs/queries/labs.apis';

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
  /** Archiving asks first. */
  confirmArchive?: boolean;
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
  openPath: labPath,
  editPath: labEditPath,
  savedPath: labPath,
};

export const LabWorkspaceContext = createContext(personalLabWorkspace);

export const useLabWorkspace = () => useContext(LabWorkspaceContext);

export const workspaceLabsQuery = (workspace: LabWorkspace) =>
  queryOptions({
    queryKey: workspace.queryKey,
    queryFn: ({ signal }) => workspace.fetchLabs(signal),
  });

export const workspaceLabQuery = (workspace: LabWorkspace, id: string) =>
  queryOptions({
    queryKey: [...workspace.queryKey, id],
    queryFn: ({ signal }) => workspace.fetchLab(id, signal),
    staleTime: 0,
  });
