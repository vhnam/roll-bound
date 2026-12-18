import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import type { Lab } from '@roll-bound/contracts';

import {
  useLabWorkspace,
  workspaceLabQuery,
} from '#/features/labs/hooks/use-lab-workspace';
import {
  toLabFields,
  toLabFormValues,
} from '#/features/labs/schema/lab-form.schema';

import {
  type CatalogStatusActions,
  useCatalogStatus,
} from '#/shared/hooks/use-catalog-status';

export function useLabStatus({
  fadeRestored = false,
}: {
  /** Restoring takes the row out of the list, so it fades first. */
  fadeRestored?: boolean;
} = {}) {
  const translate = useTranslations('labs');
  const workspace = useLabWorkspace();
  const queryClient = useQueryClient();
  return useCatalogStatus<Lab>({
    noun: translate('noun'),
    queryKey: workspace.queryKey,
    update: (lab, status) =>
      workspace.updateLab({
        id: lab.id,
        ...toLabFields(toLabFormValues(lab)),
        status,
        expectedVersion: lab.version,
      }),
    read: (id) => queryClient.fetchQuery(workspaceLabQuery(workspace, id)),
    confirmArchive: workspace.confirmArchive,
    fadeRestored,
  });
}

export type LabStatusActions = CatalogStatusActions<Lab>;
