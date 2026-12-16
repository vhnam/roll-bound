'use client';

import { useQuery } from '@tanstack/react-query';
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
    return <Unavailable message="Catalog labs cannot be edited here." />;
  }
  if (query.isPending) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading the lab"
        className="flex flex-col gap-4 p-8"
      >
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (isNotFound(query.error)) {
    return <Unavailable message="This lab was not found." />;
  }
  return (
    <div className="p-8">
      <Alert variant="destructive">
        <AlertDescription>Couldn't load this lab.</AlertDescription>
        <AlertAction>
          <Button
            variant="outline"
            size="sm"
            disabled={query.isRefetching}
            onClick={() => void query.refetch()}
          >
            {query.isRefetching ? 'Retrying…' : 'Retry'}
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
  const controller = useEditLabForm(lab);
  return (
    <LabForm
      heading={`Edit ${lab.name}`}
      labScanners={lab.scanners}
      submitLabel="Save changes"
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
            Back to labs
          </Link>
        </AlertAction>
      </Alert>
    </div>
  );
}
