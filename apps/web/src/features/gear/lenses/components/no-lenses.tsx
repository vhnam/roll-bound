import { IconAperture } from '@tabler/icons-react';

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@roll-bound/ui/components/empty';

import { AddLensButton } from '#/features/gear/lenses/components/add-lens-button';

/** First use: no lenses at all, so search and filters have nothing to act on. */
export function NoLenses() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <IconAperture aria-hidden />
        </EmptyMedia>
        <EmptyTitle>No lenses yet</EmptyTitle>
        <EmptyDescription>
          Add the lenses you shoot with to track them alongside your cameras.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <AddLensButton />
      </EmptyContent>
    </Empty>
  );
}
