import { IconCamera } from '@tabler/icons-react';

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@roll-bound/ui/components/empty';

import { AddCameraButton } from '#/features/gear/cameras/components/add-camera-button';

/** First use: no cameras at all, so search and filters have nothing to act on. */
export function NoCameras() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <IconCamera aria-hidden />
        </EmptyMedia>
        <EmptyTitle>No cameras yet</EmptyTitle>
        <EmptyDescription>
          Add your first camera to see it here.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <AddCameraButton />
      </EmptyContent>
    </Empty>
  );
}
