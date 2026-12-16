'use client';

import { IconDots } from '@tabler/icons-react';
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
import {
  expiryLabel,
  expiryStatus,
} from '#/features/film-rolls/lib/film-roll-inventory';
import { filmRollTitle } from '#/features/film-rolls/lib/film-roll-title';

function FilmRollTableRow({ roll, added }: { roll: FilmRoll; added: boolean }) {
  const deletion = useRollDelete(roll, false);
  return (
    <TableRow className="even:bg-muted/50">
      <TableCell className="whitespace-normal">
        <Link
          href={`/film/rolls/${roll.id}`}
          className="font-medium underline-offset-4 hover:underline focus-visible:underline"
        >
          {filmRollTitle(roll)}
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
            Check again
          </Button>
        )}
      </TableCell>
      <TableCell>
        <Badge variant="secondary">
          {
            (
              {
                inStock: 'In stock',
                loaded: 'Loaded',
                exposed: 'Exposed',
                sentToLab: 'Sent to lab',
                developed: 'Developed',
                discarded: 'Discarded',
              } as const
            )[roll.status]
          }
        </Badge>
        {roll.scans.length > 0 && (
          <Badge variant="outline" className="ml-2">
            Digitized
          </Badge>
        )}
        {added && (
          <Badge variant="outline" className="ml-2">
            Added
          </Badge>
        )}
        <ArchivedStockBadge stock={roll.stock} className="ml-2" />
      </TableCell>
      <TableCell>
        {expiryLabel(roll)}
        {expiryStatus(roll) === 'expired' && (
          <Badge variant="destructive" className="ml-2">
            Expired
          </Badge>
        )}
        {expiryStatus(roll) === 'expiresSoon' && (
          <Badge variant="secondary" className="ml-2">
            Expires soon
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
                aria-label={`Actions for ${filmRollTitle(roll)} ${roll.shortId}`}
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
                Add scan
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              disabled={deletion.pending}
              render={<Link href={`/film/rolls/${roll.id}/edit`} />}
            >
              Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              disabled={deletion.pending}
              onClick={() => void deletion.remove()}
            >
              Delete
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
  return (
    <Table>
      <TableCaption className="sr-only">Film rolls</TableCaption>
      <TableHeader className="sr-only">
        <TableRow>
          <TableHead scope="col">Roll</TableHead>
          <TableHead scope="col">Status</TableHead>
          <TableHead scope="col">Expiry</TableHead>
          <TableHead scope="col">Actions</TableHead>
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
