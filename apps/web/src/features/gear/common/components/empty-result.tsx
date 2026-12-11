import { Button } from '@roll-bound/ui/components/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@roll-bound/ui/components/empty';

import { OWNERSHIP_LABELS } from '../gear.constants';
import type { GearList } from '../hooks/use-gear-list';

type EmptyResultProps = {
  list: Pick<GearList, 'ownership' | 'isFiltered' | 'totalInOwnership'>;
  /** "cameras" or "lenses". */
  plural: string;
  onClear: () => void;
};

/** No rows: an empty ownership list, or nothing matches the search and filters. */
export function EmptyResult({ list, plural, onClear }: EmptyResultProps) {
  const capitalized = plural[0]!.toUpperCase() + plural.slice(1);
  const { ownership } = list;

  if (!list.isFiltered && list.totalInOwnership === 0) {
    return ownership.value === 'owned' ? (
      <Empty className="border">
        <EmptyHeader>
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
      <Empty className="border">
        <EmptyHeader>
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
    <Empty className="border">
      <EmptyHeader>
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
