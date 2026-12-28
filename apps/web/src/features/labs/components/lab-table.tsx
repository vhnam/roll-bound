'use client';

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';

import type { FilmRoll } from '@roll-bound/contracts';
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
import { restoreLabButtonId } from '#/features/labs/constants/labs.constants';
import type { useLabPreference } from '#/features/labs/hooks/use-lab-preference';
import type { LabStatusActions } from '#/features/labs/hooks/use-lab-status';
import { useLabWorkspace } from '#/features/labs/hooks/use-lab-workspace';
import { useOwnRolls } from '#/features/labs/hooks/use-own-rolls';
import { type ListedLab, labAddress } from '#/features/labs/lib/lab-inventory';

import {
  CatalogStatusBadge,
  CatalogStatusButton,
} from '#/shared/components/catalog/catalog-status';
import { FavoriteButton } from '#/shared/components/favorite-button';

const CONTACT_LINK =
  'underline-offset-4 hover:underline focus-visible:underline';

const scannedCount = (rolls: FilmRoll[], labId: string) =>
  rolls.filter((roll) => roll.scans.some((scan) => scan.labId === labId))
    .length;

export function LabTable({
  labs,
  actions,
  preference,
}: {
  labs: ListedLab[];
  actions: LabStatusActions;
  /** The caller's stars; absent where they never show (the admin catalog). */
  preference?: ReturnType<typeof useLabPreference>;
}) {
  const translate = useTranslations('labs');
  const locale = useLocale();
  const workspace = useLabWorkspace();
  // Undefined in the catalog; its data stays empty.
  const rolls = useOwnRolls();
  // One width for every row, so the columns hold while rows come and go.
  const showsRestore = labs.every(workspace.rules.canRestore);
  return (
    <Table>
      <TableCaption className="sr-only">{translate('title')}</TableCaption>
      <TableHeader className="sr-only">
        <TableRow>
          {preference && (
            <TableHead scope="col">{translate('columnFavorite')}</TableHead>
          )}
          <TableHead scope="col">{translate('columnLab')}</TableHead>
          <TableHead scope="col">{translate('columnContact')}</TableHead>
          {workspace.showOwnRolls && (
            <TableHead scope="col">{translate('columnScanned')}</TableHead>
          )}
          <TableHead scope="col">{translate('columnActions')}</TableHead>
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
            {preference && (
              <TableCell className="w-12">
                <FavoriteButton
                  name={lab.name}
                  favorite={preference.favorite(lab)}
                  isSaving={preference.isStarring(lab.id)}
                  isDisabled={preference.isStarring(lab.id)}
                  onToggle={() => void preference.toggleFavorite(lab)}
                />
              </TableCell>
            )}
            <TableCell className="whitespace-normal">
              <div className="flex items-center gap-2">
                <Link
                  href={workspace.openPath(lab.id)}
                  className="font-medium underline-offset-4 hover:underline focus-visible:underline"
                >
                  {lab.name}
                </Link>
                {lab.scope === 'personal' && (
                  <Badge variant="secondary">{translate('mine')}</Badge>
                )}
                {lab.operatingStatus !== 'open' &&
                  lab.operatingStatus !== 'unknown' && (
                    <Badge
                      variant={
                        lab.operatingStatus === 'permanentlyClosed'
                          ? 'destructive'
                          : 'warning'
                      }
                    >
                      {translate(`operating.${lab.operatingStatus}`)}
                    </Badge>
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
                    {translate('checkAgain')}
                  </Button>
                )}
              </div>
              {labAddress(lab, locale) && (
                <p className="text-xs text-muted-foreground">
                  {labAddress(lab, locale)}
                </p>
              )}
            </TableCell>
            <TableCell className="w-60">
              <div className="flex flex-col items-start gap-0.5">
                {lab.phone && (
                  <a
                    href={`tel:${lab.phone.replace(/[^+\d]/g, '')}`}
                    className={CONTACT_LINK}
                  >
                    {lab.phone}
                  </a>
                )}
                {lab.email && (
                  <a href={`mailto:${lab.email}`} className={CONTACT_LINK}>
                    {lab.email}
                  </a>
                )}
                {!lab.phone && !lab.email && '—'}
              </div>
            </TableCell>
            {workspace.showOwnRolls && (
              <TableCell className="w-36">
                {rolls.data
                  ? translate('scanned', {
                      count: scannedCount(rolls.data, lab.id),
                    })
                  : '—'}
              </TableCell>
            )}
            <TableCell className={showsRestore ? 'w-44' : 'w-12'}>
              {workspace.rules.canEdit(lab) && (
                <div className="flex items-center justify-end gap-2">
                  {workspace.rules.canRestore(lab) && (
                    <CatalogStatusButton
                      id={restoreLabButtonId(lab.id)}
                      status={lab.status}
                      aria-label={translate('restoreName', { name: lab.name })}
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
