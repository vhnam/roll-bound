import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';

import { Button } from '@roll-bound/ui/components/button';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from '@roll-bound/ui/components/pagination';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@roll-bound/ui/components/select';

import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZES,
  type Paging,
} from '#/shared/lib/list/paging';

const SIZE_ITEMS = Object.fromEntries(
  PAGE_SIZES.map((size) => [String(size), String(size)])
);

/**
 * Rows per page, Previous and Next under a list. Shown when the rows fill more than one
 * page, and while another size than the default is chosen, so the choice can be undone.
 */
export function ListPagination({ paging }: { paging: Paging }) {
  const translate = useTranslations('list');
  const { page, pageCount, pageSize, setPage, setPageSize } = paging;
  if (pageCount <= 1 && pageSize === DEFAULT_PAGE_SIZE) return null;

  return (
    <Pagination className="items-center justify-between gap-4 border-t p-2">
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        {translate('rowsPerPage')}
        <Select
          items={SIZE_ITEMS}
          value={String(pageSize)}
          onValueChange={(value) => setPageSize(Number(value))}
        >
          <SelectTrigger size="sm" className="w-16">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PAGE_SIZES.map((size) => (
              <SelectItem key={size} value={String(size)}>
                {size}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>
      <PaginationContent>
        <PaginationItem>
          <Button
            variant="ghost"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            <IconChevronLeft data-icon="inline-start" />
            {translate('previous')}
          </Button>
        </PaginationItem>
        <PaginationItem>
          <p
            aria-live="polite"
            className="px-3 text-sm text-muted-foreground tabular-nums"
          >
            {translate('pageOf', { page, pageCount })}
          </p>
        </PaginationItem>
        <PaginationItem>
          <Button
            variant="ghost"
            disabled={page === pageCount}
            onClick={() => setPage(page + 1)}
          >
            {translate('next')}
            <IconChevronRight data-icon="inline-end" />
          </Button>
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
