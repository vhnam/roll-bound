import type { ReactNode } from 'react';

import { Button } from '@roll-bound/ui/components/button';
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@roll-bound/ui/components/empty';

import { EmptyList } from '#/shared/components/list/empty-list';

/** A catalog item's name in the list's text, in lower case. */
type Noun = { one: string; many: string };

/** The results line under a catalog list's search, with Clear. */
export function CatalogResultsLine({
  noun,
  shown,
  total,
  search,
  canClear,
  onClear,
}: {
  noun: Noun;
  shown: number;
  /** Every item the list holds, before the tabs, search and filters. */
  total: number;
  search: string;
  canClear: boolean;
  onClear: () => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <p aria-live="polite" className="text-sm text-muted-foreground">
        {search
          ? `${shown} of ${total} ${noun.many} match “${search}”`
          : `${shown} ${shown === 1 ? noun.one : noun.many}`}
      </p>
      <Button
        variant="ghost"
        size="sm"
        aria-label="Clear filters"
        className={canClear ? undefined : 'invisible'}
        onClick={onClear}
      >
        Clear
      </Button>
    </div>
  );
}

/** Inside a catalog list's frame: the table, or why there are no rows. */
export function CatalogListContent({
  icon,
  noun,
  isArchivedEmpty,
  archivedDescription,
  isEmpty,
  emptyDescription,
  hasRows,
  onClear,
  children,
}: {
  icon: ReactNode;
  noun: Noun;
  /** The Archived tab is open and holds nothing. */
  isArchivedEmpty: boolean;
  archivedDescription: string;
  /** Nothing in the list at all. */
  isEmpty: boolean;
  emptyDescription: string;
  hasRows: boolean;
  onClear: () => void;
  /** The table. */
  children: ReactNode;
}) {
  if (isArchivedEmpty) {
    return (
      <EmptyList
        icon={icon}
        title={`No archived ${noun.many}`}
        description={archivedDescription}
      />
    );
  }
  if (isEmpty) {
    return (
      <EmptyList
        icon={icon}
        title={`No ${noun.many} yet`}
        description={emptyDescription}
      />
    );
  }
  if (hasRows) return children;
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>No matches</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" size="sm" onClick={onClear}>
          Clear filters
        </Button>
      </EmptyContent>
    </Empty>
  );
}
