import { IconCamera } from '@tabler/icons-react';

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@roll-bound/ui/components/empty';

/** First use: no cameras at all, shown inside the list frame. */
export function NoCameras() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <IconCamera aria-hidden />
        </EmptyMedia>
        <EmptyTitle>No cameras yet</EmptyTitle>
        <EmptyDescription>
          Add your first camera to see it here.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
