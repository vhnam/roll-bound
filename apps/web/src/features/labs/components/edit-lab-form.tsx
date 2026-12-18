'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { ReactNode } from 'react';

import type { Lab } from '@roll-bound/contracts';
import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import { LabForm } from '#/features/labs/components/lab-form';
import { useEditLabForm } from '#/features/labs/hooks/use-edit-lab-form';
import {
  useLabWorkspace,
  workspaceLabQuery,
} from '#/features/labs/hooks/use-lab-workspace';

import { CatalogStatusBadge } from '#/shared/components/catalog/catalog-status';
import { isNotFound } from '#/shared/lib/api-client';

/** Header actions in place of the status badge, such as the catalog's Archive. */
export type LabEditActions = (
  lab: Lab,
  controller: ReturnType<typeof useEditLabForm>
) => ReactNode;

export function EditLabForm({
  id,
  renderActions,
}: {
  id: string;
  renderActions?: LabEditActions;
}) {
  const translate = useTranslations('labs');
  const workspace = useLabWorkspace();
  const query = useQuery({
    ...workspaceLabQuery(workspace, id),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  if (query.data && workspace.rules.canEdit(query.data)) {
    return <LoadedLabForm lab={query.data} renderActions={renderActions} />;
  }
  if (query.data) {
    return <Unavailable message={translate('catalogReadOnly')} />;
  }
  if (query.isPending) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={translate('loadingOne')}
        className="flex flex-col gap-4 p-8"
      >
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (isNotFound(query.error)) {
    return <Unavailable message={translate('notFound')} />;
  }
  return (
    <div className="p-8">
      <Alert variant="destructive">
        <AlertDescription>{translate('loadOneFailed')}</AlertDescription>
        <AlertAction>
          <Button
            variant="outline"
            size="sm"
            disabled={query.isRefetching}
            onClick={() => void query.refetch()}
          >
            {translate(query.isRefetching ? 'retrying' : 'retry')}
          </Button>
        </AlertAction>
      </Alert>
    </div>
  );
}

function LoadedLabForm({
  lab,
  renderActions,
}: {
  lab: Lab;
  renderActions?: LabEditActions;
}) {
  const translate = useTranslations('labs');
  const controller = useEditLabForm(lab);
  return (
    <LabForm
      heading={translate('edit', { name: lab.name })}
      labScanners={lab.scanners}
      submitLabel={translate('saveChanges')}
      controller={controller}
      headerActions={
        renderActions ? (
          renderActions(lab, controller)
        ) : (
          <CatalogStatusBadge status={lab.status} />
        )
      }
    />
  );
}

function Unavailable({ message }: { message: string }) {
  const translate = useTranslations('labs');
  const workspace = useLabWorkspace();
  return (
    <div className="p-8">
      <Alert variant="destructive">
        <AlertDescription>{message}</AlertDescription>
        <AlertAction>
          <Link
            href={workspace.listPath}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            {translate('back')}
          </Link>
        </AlertAction>
      </Alert>
    </div>
  );
}
