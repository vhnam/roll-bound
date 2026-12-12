import { Fragment, type ReactNode } from 'react';

import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from '@roll-bound/ui/components/table';

import type { GearList } from '#/features/gear/common/hooks/use-gear-list';
import { type GearItem } from '#/features/gear/common/lib/gear-inventory';

import { ListPagination } from '#/shared/components/list/list-pagination';

type GearTableProps<Item extends GearItem> = {
  list: GearList<Item>;
  /** One row; the table gives the headings and the order. */
  renderRow: (item: Item) => ReactNode;
};

/** The rows of a camera or lens list. The headings are for screen readers; the sort menu orders. */
export function GearTable<Item extends GearItem>({
  list,
  renderRow,
}: GearTableProps<Item>) {
  const { table } = list;

  return (
    <>
      <Table>
        <TableHeader className="sr-only">
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => (
                <TableHead key={header.id}>
                  <table.FlexRender header={header} />
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {list.paging.pageRows.map((item) => (
            <Fragment key={item.id}>{renderRow(item)}</Fragment>
          ))}
        </TableBody>
      </Table>
      <ListPagination paging={list.paging} />
    </>
  );
}
