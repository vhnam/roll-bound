import {
  IconArrowDown,
  IconArrowUp,
  IconArrowsSort,
  IconDots,
  IconStar,
  IconStarFilled,
} from '@tabler/icons-react';
import { cn } from 'cn';
import Link from 'next/link';

import {
  formatFocalLength,
  formatMaxAperture,
  gearTitle,
} from '@/features/gear/common';
import {
  lensEditPath,
  lensNameId,
} from '@/features/gear/lenses/constants/lenses.constants';
import type { LensList } from '@/features/gear/lenses/hooks/use-lens-list';
import { mountLabel } from '@/features/gear/lenses/lib/lens-inventory';
import type { Lens } from '@/features/gear/lenses/queries';
import { Button } from '@roll-bound/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@roll-bound/ui/components/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@roll-bound/ui/components/table';

type LensTableProps = {
  list: LensList;
};

// Headings that name an icon-only column are for screen readers only.
const HIDDEN_HEADINGS = new Set(['favorite', 'actions']);

export function LensTable({ list }: LensTableProps) {
  const { table } = list;

  return (
    <div className="border bg-card">
      <Table>
        <TableHeader className="bg-muted/50">
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => {
                const direction = header.column.getIsSorted();
                const label = <table.FlexRender header={header} />;
                return (
                  <TableHead
                    key={header.id}
                    className="text-muted-foreground"
                    aria-sort={
                      direction === 'asc'
                        ? 'ascending'
                        : direction === 'desc'
                          ? 'descending'
                          : undefined
                    }
                  >
                    {header.column.getCanSort() ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className={cn(
                          '-ml-2.5 text-muted-foreground hover:text-foreground',
                          direction && 'text-foreground'
                        )}
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {label}
                        {direction === 'asc' ? (
                          <IconArrowUp aria-hidden data-icon="inline-end" />
                        ) : direction === 'desc' ? (
                          <IconArrowDown aria-hidden data-icon="inline-end" />
                        ) : (
                          <IconArrowsSort
                            aria-hidden
                            data-icon="inline-end"
                            className="opacity-50"
                          />
                        )}
                      </Button>
                    ) : (
                      <span
                        className={
                          HIDDEN_HEADINGS.has(header.id) ? 'sr-only' : undefined
                        }
                      >
                        {label}
                      </span>
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {list.rows.map((lens) => (
            <LensRow key={lens.id} lens={lens} list={list} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function LensRow({ lens, list }: { lens: Lens; list: LensList }) {
  const title = gearTitle(lens);
  const pending = list.pending.get(lens.id);
  const shortId = list.shortIdById.get(lens.id);
  // Shows the new value while it saves; a failed save puts the saved one back.
  const favorite = pending === 'favorite' ? !lens.favorite : lens.favorite;

  return (
    <TableRow
      className="cursor-pointer focus-within:bg-muted/50 hover:bg-muted/50"
      onClick={(event) => {
        // The star, the link and the menu (portaled, but its events bubble here) act on their own.
        if ((event.target as Element).closest('button, a, [role="menu"]'))
          return;
        list.openLens(lens.id);
      }}
    >
      <TableCell className="w-12">
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            'size-11',
            favorite
              ? 'text-primary hover:text-primary'
              : 'text-muted-foreground'
          )}
          aria-label={`Favorite, ${title}`}
          aria-pressed={favorite}
          // Stays focusable while saving, so a keyboard user keeps their place.
          focusableWhenDisabled
          disabled={pending !== undefined}
          onClick={() => list.toggleFavorite(lens)}
        >
          {favorite ? (
            <IconStarFilled
              className={cn(
                pending === 'favorite' &&
                  'motion-safe:animate-in motion-safe:duration-200 motion-safe:zoom-in-50'
              )}
            />
          ) : (
            <IconStar />
          )}
        </Button>
      </TableCell>
      <TableCell className="whitespace-normal">
        <Link
          id={lensNameId(lens.id)}
          href={lensEditPath(lens.id)}
          className="flex min-h-11 flex-col justify-center py-1 font-medium hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {title}
          {lens.nickname && (
            <span className="font-normal text-muted-foreground">
              {lens.brand} {lens.model}
            </span>
          )}
          {shortId && (
            <span className="font-normal text-muted-foreground">
              ID {shortId}
            </span>
          )}
        </Link>
        {pending === 'ownership' && (
          <span className="text-muted-foreground">Moving…</span>
        )}
      </TableCell>
      <TableCell>{formatFocalLength(lens)}</TableCell>
      <TableCell>{formatMaxAperture(lens)}</TableCell>
      <TableCell>{mountLabel(lens)}</TableCell>
      <TableCell>
        {lens.serialNumber ?? <span className="text-muted-foreground">—</span>}
      </TableCell>
      <TableCell className="w-12 text-right">
        <DropdownMenu>
          {/* Not disabled while a change saves: that would drop keyboard focus. The changing items are disabled instead. */}
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="size-11 text-muted-foreground hover:text-foreground aria-expanded:text-foreground"
                aria-label={`Actions for ${title}`}
              />
            }
          >
            <IconDots />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => list.openLens(lens.id)}>
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={pending !== undefined}
              onClick={() => list.changeOwnership(lens)}
            >
              {lens.ownership === 'owned'
                ? 'Mark as no longer owned'
                : 'Restore'}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              disabled={pending !== undefined}
              onClick={() => list.deletion.open(lens)}
            >
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}
