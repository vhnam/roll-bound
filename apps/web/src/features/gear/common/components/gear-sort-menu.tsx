import { IconArrowsSort, IconChevronDown } from '@tabler/icons-react';

import { Button } from '@roll-bound/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@roll-bound/ui/components/dropdown-menu';

import type { GearList } from '#/features/gear/common/hooks/use-gear-list';
import { type GearItem } from '#/features/gear/common/lib/gear-inventory';

/** The order of a gear list: which value, and which way. */
export function GearSortMenu<Item extends GearItem>({
  list,
}: {
  list: GearList<Item>;
}) {
  const columns = list.table
    .getVisibleLeafColumns()
    .filter((column) => column.getCanSort());
  // With no chosen order, the list is by name, ascending: the first sortable column.
  const current = columns.find((column) => column.getIsSorted()) ?? columns[0]!;
  const isDescending = current.getIsSorted() === 'desc';
  const label = String(current.columnDef.header);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" />}>
        <IconArrowsSort aria-hidden data-icon="inline-start" />
        Sort: {label}
        <IconChevronDown aria-hidden data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          value={current.id}
          onValueChange={(id) =>
            list.table.setSorting([{ id: id as string, desc: isDescending }])
          }
        >
          {columns.map((column) => (
            <DropdownMenuRadioItem key={column.id} value={column.id}>
              {String(column.columnDef.header)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={isDescending ? 'desc' : 'asc'}
          onValueChange={(direction) =>
            list.table.setSorting([
              { id: current.id, desc: direction === 'desc' },
            ])
          }
        >
          <DropdownMenuRadioItem value="asc">Ascending</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="desc">Descending</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
