import { skipToken, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import type { LabStatusActions } from '#/features/labs/hooks/use-lab-status';
import { useLabWorkspace } from '#/features/labs/hooks/use-lab-workspace';

import { CatalogArchiveDialog } from '#/shared/components/catalog/catalog-archive-dialog';

/** Opens only in a workspace that confirms archiving. */
export function LabArchiveDialog({ actions }: { actions: LabStatusActions }) {
  const translate = useTranslations('labs');
  const { fetchRollCounts } = useLabWorkspace();
  const lab = actions.confirming;
  const counts = useQuery({
    queryKey: ['lab-roll-counts', lab?.id],
    queryFn:
      lab && fetchRollCounts
        ? ({ signal }) => fetchRollCounts(signal)
        : skipToken,
    // Rolls change on other accounts, so every opening counts again.
    gcTime: 0,
  });
  return (
    <CatalogArchiveDialog
      open={lab !== null}
      title={lab?.name ?? ''}
      rollCount={
        counts.data?.find((item) => item.id === lab?.id)?.rollCount ?? null
      }
      isError={counts.isError}
      choice={translate('choice')}
      onCancel={actions.cancelArchive}
      onConfirm={actions.confirmArchive}
    />
  );
}
