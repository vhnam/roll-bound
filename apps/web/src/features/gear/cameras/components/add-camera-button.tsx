import { IconPlus } from '@tabler/icons-react';
import Link from 'next/link';

import { Button } from '@roll-bound/ui/components/button';

import {
  ADD_CAMERA_ID,
  NEW_CAMERA_PATH,
} from '#/features/gear/cameras/constants/cameras.constants';

/** Only one is on screen at a time, so it keeps the ID that focus returns to after a delete. */
export function AddCameraButton() {
  return (
    <Button
      id={ADD_CAMERA_ID}
      nativeButton={false}
      render={<Link href={NEW_CAMERA_PATH} />}
    >
      <IconPlus data-icon="inline-start" />
      Add camera
    </Button>
  );
}
