import { IconAperture } from '@tabler/icons-react';

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@roll-bound/ui/components/empty';

/** First use: no lenses at all, shown inside the list frame. */
export function NoLenses() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <IconAperture aria-hidden />
        </EmptyMedia>
        <EmptyTitle>No lenses yet</EmptyTitle>
        <EmptyDescription>
          Add the lenses you shoot with to track them alongside your cameras.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
