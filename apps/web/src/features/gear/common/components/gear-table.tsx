import {
  IconArrowDown,
  IconArrowUp,
  IconArrowsSort,
} from '@tabler/icons-react';
import { cn } from 'cn';
import { Fragment, type ReactNode } from 'react';

import { Button } from '@roll-bound/ui/components/button';
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from '@roll-bound/ui/components/table';

import { type GearItem } from '#/features/gear/common/gear-inventory';
import type { GearList } from '#/features/gear/common/hooks/use-gear-list';

type GearTableProps<Item extends GearItem> = {
  list: GearList<Item>;
  /** One row; the table gives the headings and the order. */
  renderRow: (item: Item) => ReactNode;
};

// Headings that name an icon-only column are for screen readers only.
const HIDDEN_HEADINGS = new Set(['favorite', 'actions']);

/** The table of a camera or lens list: sortable headings, then a row per item. */
export function GearTable<Item extends GearItem>({
  list,
  renderRow,
}: GearTableProps<Item>) {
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
          {list.rows.map((item) => (
            <Fragment key={item.id}>{renderRow(item)}</Fragment>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
