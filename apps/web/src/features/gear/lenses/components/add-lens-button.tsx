import { IconPlus } from '@tabler/icons-react';
import Link from 'next/link';

import { Button } from '@roll-bound/ui/components/button';

import {
  ADD_LENS_ID,
  NEW_LENS_PATH,
} from '#/features/gear/lenses/constants/lenses.constants';

/** Only one is on screen at a time, so it keeps the ID that focus returns to after a delete. */
export function AddLensButton() {
  return (
    <Button
      id={ADD_LENS_ID}
      nativeButton={false}
      render={<Link href={NEW_LENS_PATH} />}
    >
      <IconPlus data-icon="inline-start" />
      Add lens
    </Button>
  );
}
