import type { GearList } from '#/features/gear/common/hooks/use-gear-list';
import { type GearItem } from '#/features/gear/common/lib/gear-inventory';

import { ListSortMenu } from '#/shared/components/list/list-sort-menu';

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
  return (
    <ListSortMenu
      options={columns.map((column) => ({
        value: column.id,
        label: String(column.columnDef.header),
      }))}
      value={current.id}
      direction={isDescending ? 'desc' : 'asc'}
      onValueChange={(id) =>
        list.table.setSorting([{ id, desc: isDescending }])
      }
      onDirectionChange={(direction) =>
        list.table.setSorting([{ id: current.id, desc: direction === 'desc' }])
      }
    />
  );
}
