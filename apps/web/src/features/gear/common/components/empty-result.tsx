import type { ReactNode } from 'react';

import { Button } from '@roll-bound/ui/components/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@roll-bound/ui/components/empty';

import {
  type GearNoun,
  OWNERSHIP_LABELS,
} from '#/features/gear/common/gear.constants';
import type { GearList } from '#/features/gear/common/hooks/use-gear-list';

type EmptyResultProps = {
  list: Pick<GearList, 'ownership' | 'isFiltered' | 'totalInOwnership'>;
  plural: GearNoun['many'];
  /** The gear type's icon, as in its first empty state. */
  icon: ReactNode;
  onClear: () => void;
};

/** No rows: an empty ownership list, or nothing matches the search and filters. */
export function EmptyResult({ list, plural, icon, onClear }: EmptyResultProps) {
  const capitalized = plural[0]!.toUpperCase() + plural.slice(1);
  const { ownership } = list;
  const media = <EmptyMedia variant="icon">{icon}</EmptyMedia>;

  if (!list.isFiltered && list.totalInOwnership === 0) {
    return ownership.value === 'owned' ? (
      <Empty className="border bg-card">
        <EmptyHeader>
          {media}
          <EmptyTitle>No owned {plural}</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button
            variant="outline"
            size="sm"
            onClick={() => ownership.show('previouslyOwned')}
          >
            Show previously owned {plural}
          </Button>
        </EmptyContent>
      </Empty>
    ) : (
      <Empty className="border bg-card">
        <EmptyHeader>
          {media}
          <EmptyTitle>No previously owned {plural}</EmptyTitle>
          <EmptyDescription>
            {capitalized} you no longer own appear here.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const { other } = ownership;
  const otherMatches = other ? ownership.counts[other].matches : 0;

  return (
    <Empty className="border bg-card">
      <EmptyHeader>
        {media}
        <EmptyTitle>No matches</EmptyTitle>
        {other && otherMatches > 0 && (
          <EmptyDescription>
            {otherMatches} {otherMatches === 1 ? 'match' : 'matches'} in{' '}
            {OWNERSHIP_LABELS[other]}.{' '}
            <Button
              variant="link"
              className="h-auto p-0 text-xs/relaxed"
              onClick={() => ownership.show(other)}
            >
              {otherMatches === 1 ? 'Show it' : 'Show them'}
            </Button>
          </EmptyDescription>
        )}
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" size="sm" onClick={onClear}>
          Clear search and filters
        </Button>
      </EmptyContent>
    </Empty>
  );
}
