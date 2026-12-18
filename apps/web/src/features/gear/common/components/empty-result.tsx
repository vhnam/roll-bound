import { useTranslations } from 'next-intl';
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

import type { GearNoun } from '#/features/gear/common/constants/gear.constants';
import { useGearLabels } from '#/features/gear/common/hooks/use-gear-labels';
import type { GearList } from '#/features/gear/common/hooks/use-gear-list';

type EmptyResultProps = {
  list: Pick<GearList, 'ownership' | 'isFiltered' | 'totalInOwnership'>;
  noun: GearNoun['one'];
  /** The gear type's icon, as in its first empty state. */
  icon: ReactNode;
  onClear: () => void;
};

/** No rows: an empty ownership list, or nothing matches the search and filters. */
export function EmptyResult({ list, noun, icon, onClear }: EmptyResultProps) {
  const translate = useTranslations('gear.empty');
  const labels = useGearLabels();
  const { ownership } = list;
  const media = <EmptyMedia variant="icon">{icon}</EmptyMedia>;

  if (!list.isFiltered && list.totalInOwnership === 0) {
    return ownership.value === 'owned' ? (
      <Empty>
        <EmptyHeader>
          {media}
          <EmptyTitle>{translate('noOwned', { type: noun })}</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button
            variant="outline"
            size="sm"
            onClick={() => ownership.show('previouslyOwned')}
          >
            {translate('showPreviouslyOwned', { type: noun })}
          </Button>
        </EmptyContent>
      </Empty>
    ) : (
      <Empty>
        <EmptyHeader>
          {media}
          <EmptyTitle>
            {translate('noPreviouslyOwned', { type: noun })}
          </EmptyTitle>
          <EmptyDescription>
            {translate('previouslyOwnedHint', { type: noun })}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const { other } = ownership;
  const otherMatches = other ? ownership.counts[other].matches : 0;

  return (
    <Empty>
      <EmptyHeader>
        {media}
        <EmptyTitle>{translate('noMatches')}</EmptyTitle>
        {other && otherMatches > 0 && (
          <EmptyDescription>
            {translate('otherMatches', {
              count: otherMatches,
              list: labels.ownership[other],
            })}{' '}
            <Button
              variant="link"
              className="h-auto p-0 text-xs/relaxed"
              onClick={() => ownership.show(other)}
            >
              {translate('showThem', { count: otherMatches })}
            </Button>
          </EmptyDescription>
        )}
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" size="sm" onClick={onClear}>
          {translate('clear')}
        </Button>
      </EmptyContent>
    </Empty>
  );
}
