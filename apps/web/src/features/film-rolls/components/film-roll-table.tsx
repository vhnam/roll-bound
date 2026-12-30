'use client';

import { IconDots } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import type { FilmRoll } from '@roll-bound/contracts';
import { Badge } from '@roll-bound/ui/components/badge';
import { Button } from '@roll-bound/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@roll-bound/ui/components/dropdown-menu';
import { Spinner } from '@roll-bound/ui/components/spinner';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@roll-bound/ui/components/table';

import { ArchivedStockBadge } from '#/features/film-rolls/components/archived-stock-badge';
import { useRollDelete } from '#/features/film-rolls/hooks/use-film-rolls';

import { ROLL_STATUS_VARIANTS } from '#/shared/constants/roll-status-variants';
import { useLabels } from '#/shared/hooks/use-labels';
import { useRollStatusLabels } from '#/shared/hooks/use-roll-status-labels';
import { expiryLabel, expiryStatus } from '#/shared/lib/film-roll-expiry';
import { filmRollTitle } from '#/shared/lib/film-roll-title';

function FilmRollTableRow({ roll, added }: { roll: FilmRoll; added: boolean }) {
  const translate = useTranslations('filmRolls.table');
  const labels = useLabels();
  const statusLabels = useRollStatusLabels();
  const deletion = useRollDelete(roll, false);
  return (
    <TableRow className="even:bg-muted/50">
      <TableCell className="whitespace-normal">
        <Link
          href={`/film/rolls/${roll.id}`}
          className="font-medium underline-offset-4 hover:underline focus-visible:underline"
        >
          {filmRollTitle(roll, labels)}
        </Link>
        <p className="font-mono text-xs text-muted-foreground">
          {roll.shortId}
        </p>
        {deletion.notice && (
          <p role="alert" className="text-sm text-destructive">
            {deletion.notice}
          </p>
        )}
        {deletion.uncertain && (
          <Button
            variant="link"
            size="sm"
            disabled={deletion.pending}
            onClick={deletion.checkAgain}
          >
            {translate('checkAgain')}
          </Button>
        )}
      </TableCell>
      <TableCell>
        <Badge variant={ROLL_STATUS_VARIANTS[roll.status]}>
          {statusLabels[roll.status]}
        </Badge>
        {roll.scans.length > 0 && (
          <Badge variant="outline" className="ml-2">
            {translate('digitized')}
          </Badge>
        )}
        {added && (
          <Badge variant="outline" className="ml-2">
            {translate('added')}
          </Badge>
        )}
        <ArchivedStockBadge stock={roll.stock} className="ml-2" />
      </TableCell>
      <TableCell className="whitespace-normal">
        {roll.loading?.cameraTitle || translate('cameraNotRecorded')}
      </TableCell>
      <TableCell className="whitespace-normal">
        {roll.selfDeveloped
          ? translate('selfDeveloped')
          : (roll.developmentLabName ?? translate('labNotRecorded'))}
      </TableCell>
      <TableCell>
        {expiryLabel(roll, translate('notRecorded'))}
        {expiryStatus(roll) === 'expired' && (
          <Badge variant="destructive" className="ml-2">
            {translate('expired')}
          </Badge>
        )}
        {expiryStatus(roll) === 'expiresSoon' && (
          <Badge variant="warning" className="ml-2">
            {translate('expiresSoon')}
          </Badge>
        )}
      </TableCell>
      <TableCell className="w-12 text-right">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="size-11 text-muted-foreground hover:text-foreground aria-expanded:text-foreground"
                aria-label={translate('actionsFor', {
                  title: `${filmRollTitle(roll, labels)} ${roll.shortId}`,
                })}
              />
            }
          >
            {deletion.pending ? <Spinner aria-hidden /> : <IconDots />}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-30">
            {['sentToLab', 'developed'].includes(roll.status) && (
              <DropdownMenuItem
                render={<Link href={`/film/rolls/${roll.id}?addScan=1`} />}
              >
                {translate('addScan')}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              disabled={deletion.pending}
              render={<Link href={`/film/rolls/${roll.id}/edit`} />}
            >
              {translate('edit')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              disabled={deletion.pending}
              onClick={() => void deletion.remove()}
            >
              {translate('delete')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}

export function FilmRollTable({
  rolls,
  added,
}: {
  rolls: FilmRoll[];
  added: Set<string>;
}) {
  const translate = useTranslations('filmRolls.table');
  return (
    <Table>
      <TableCaption className="sr-only">{translate('caption')}</TableCaption>
      <TableHeader className="sr-only">
        <TableRow>
          <TableHead scope="col">{translate('roll')}</TableHead>
          <TableHead scope="col">{translate('status')}</TableHead>
          <TableHead scope="col">{translate('camera')}</TableHead>
          <TableHead scope="col">{translate('developmentLab')}</TableHead>
          <TableHead scope="col">{translate('expiry')}</TableHead>
          <TableHead scope="col">{translate('actions')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rolls.map((roll) => (
          <FilmRollTableRow
            key={roll.id}
            roll={roll}
            added={added.has(roll.id)}
          />
        ))}
      </TableBody>
    </Table>
  );
}
