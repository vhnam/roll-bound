import { OWNERSHIP_LABELS } from '@/features/gear/common';
import type { LensList } from '@/features/gear/lenses/hooks/use-lens-list';
import { Button } from '@roll-bound/ui/components/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@roll-bound/ui/components/empty';

type EmptyResultProps = {
  list: LensList;
  onClear: () => void;
};

/** No rows: an empty ownership list, or nothing matches the search and filters. */
export function EmptyResult({ list, onClear }: EmptyResultProps) {
  const { ownership } = list;

  if (!list.isFiltered && list.totalInOwnership === 0) {
    return ownership.value === 'owned' ? (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>No owned lenses</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button
            variant="outline"
            size="sm"
            onClick={() => ownership.show('previouslyOwned')}
          >
            Show previously owned lenses
          </Button>
        </EmptyContent>
      </Empty>
    ) : (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>No previously owned lenses</EmptyTitle>
          <EmptyDescription>
            Lenses you no longer own appear here.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const otherMatches = ownership.counts[ownership.other].matches;

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>No matches</EmptyTitle>
        {otherMatches > 0 && (
          <EmptyDescription>
            {otherMatches} {otherMatches === 1 ? 'match' : 'matches'} in{' '}
            {OWNERSHIP_LABELS[ownership.other]}.{' '}
            <Button
              variant="link"
              className="h-auto p-0 text-xs/relaxed"
              onClick={() => ownership.show(ownership.other)}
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
