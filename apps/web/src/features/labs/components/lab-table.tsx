'use client';

import Link from 'next/link';

import type { Lab } from '@roll-bound/contracts';
import { Badge } from '@roll-bound/ui/components/badge';
import { Button } from '@roll-bound/ui/components/button';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@roll-bound/ui/components/table';

import { LabRowMenu } from '#/features/labs/components/lab-row-menu';
import {
  OPERATING_STATUS_LABELS,
  SERVICE_ANSWER_LABELS,
  confirmedListLabel,
  restoreLabButtonId,
} from '#/features/labs/constants/labs.constants';
import type { LabStatusActions } from '#/features/labs/hooks/use-lab-status';
import { useLabWorkspace } from '#/features/labs/hooks/use-lab-workspace';
import { labPlace } from '#/features/labs/lib/lab-inventory';

import {
  CatalogStatusBadge,
  CatalogStatusButton,
} from '#/shared/components/catalog/catalog-status';
import { FILM_PROCESS_LABELS } from '#/shared/constants/film-process-labels';

export function LabTable({
  labs,
  actions,
}: {
  labs: Lab[];
  actions: LabStatusActions;
}) {
  const workspace = useLabWorkspace();
  // One width for every row, so the columns hold while rows come and go.
  const showsRestore = labs.every(workspace.rules.canRestore);
  return (
    <Table>
      <TableCaption className="sr-only">Labs</TableCaption>
      <TableHeader className="sr-only">
        <TableRow>
          <TableHead scope="col">Lab</TableHead>
          <TableHead scope="col">Development</TableHead>
          <TableHead scope="col">Scanning</TableHead>
          <TableHead scope="col">Operating status</TableHead>
          <TableHead scope="col">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {labs.map((lab) => (
          <TableRow
            key={lab.id}
            className={
              actions.isLeaving(lab.id)
                ? 'opacity-0 transition-opacity duration-200 even:bg-muted/50'
                : 'even:bg-muted/50'
            }
          >
            <TableCell className="whitespace-normal">
              <div className="flex items-center gap-2">
                <Link
                  href={workspace.openPath(lab.id)}
                  className="font-medium underline-offset-4 hover:underline focus-visible:underline"
                >
                  {lab.name}
                </Link>
                {lab.scope === 'personal' && (
                  <Badge variant="secondary">Mine</Badge>
                )}
                {lab.status === 'archived' && (
                  <CatalogStatusBadge status={lab.status} />
                )}
                {actions.isUnconfirmed(lab.id) && (
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => actions.checkAgain(lab.id)}
                  >
                    Check again
                  </Button>
                )}
              </div>
              {labPlace(lab) && (
                <p className="text-xs text-muted-foreground">{labPlace(lab)}</p>
              )}
            </TableCell>
            <TableCell>
              {confirmedListLabel(
                lab.developmentProcesses,
                FILM_PROCESS_LABELS
              )}
            </TableCell>
            <TableCell>{SERVICE_ANSWER_LABELS[lab.scanning]}</TableCell>
            <TableCell>
              {lab.operatingStatus === 'permanentlyClosed' ? (
                <Badge variant="outline">
                  {OPERATING_STATUS_LABELS.permanentlyClosed}
                </Badge>
              ) : (
                OPERATING_STATUS_LABELS[lab.operatingStatus]
              )}
            </TableCell>
            <TableCell className={showsRestore ? 'w-44' : 'w-12'}>
              {workspace.rules.canEdit(lab) && (
                <div className="flex items-center justify-end gap-2">
                  {workspace.rules.canRestore(lab) && (
                    <CatalogStatusButton
                      id={restoreLabButtonId(lab.id)}
                      status={lab.status}
                      aria-label={`Restore ${lab.name}`}
                      isPending={actions.isPending(lab.id)}
                      onClick={() => actions.changeStatus(lab)}
                    />
                  )}
                  <LabRowMenu lab={lab} actions={actions} />
                </div>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
