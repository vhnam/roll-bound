import { useTranslations } from 'next-intl';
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
  const translate = useTranslations('catalog');
  return (
    <div className="flex items-center gap-3">
      <p aria-live="polite" className="text-sm text-muted-foreground">
        {search
          ? translate('matches', { shown, total, noun: noun.many, search })
          : translate('count', {
              shown,
              noun: shown === 1 ? noun.one : noun.many,
            })}
      </p>
      <Button
        variant="ghost"
        size="sm"
        aria-label={translate('clearFilters')}
        className={canClear ? undefined : 'invisible'}
        onClick={onClear}
      >
        {translate('clear')}
      </Button>
    </div>
  );
}

type CatalogListState = 'archivedEmpty' | 'empty' | 'noMatch' | 'rows';

/** Which state wins when more than one is true. */
export function catalogListState({
  isArchivedEmpty,
  total,
  shown,
}: {
  /** The Archived tab is open and holds nothing. */
  isArchivedEmpty: boolean;
  total: number;
  shown: number;
}): CatalogListState {
  if (isArchivedEmpty) return 'archivedEmpty';
  if (total === 0) return 'empty';
  return shown > 0 ? 'rows' : 'noMatch';
}

/** Inside a catalog list's frame: the table, or why there are no rows. */
export function CatalogListContent({
  icon,
  noun,
  state,
  archivedDescription,
  emptyDescription,
  onClear,
  children,
}: {
  icon: ReactNode;
  noun: Noun;
  state: CatalogListState;
  archivedDescription: string;
  emptyDescription: string;
  onClear: () => void;
  /** The table. */
  children: ReactNode;
}) {
  const translate = useTranslations('catalog');
  if (state === 'archivedEmpty') {
    return (
      <EmptyList
        icon={icon}
        title={translate('noArchived', { noun: noun.many })}
        description={archivedDescription}
      />
    );
  }
  if (state === 'empty') {
    return (
      <EmptyList
        icon={icon}
        title={translate('noneYet', { noun: noun.many })}
        description={emptyDescription}
      />
    );
  }
  if (state === 'rows') return children;
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{translate('noMatches')}</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" size="sm" onClick={onClear}>
          {translate('clearFilters')}
        </Button>
      </EmptyContent>
    </Empty>
  );
}
