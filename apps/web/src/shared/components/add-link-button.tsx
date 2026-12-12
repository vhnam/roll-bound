import { IconPlus } from '@tabler/icons-react';
import Link from 'next/link';

import { Button } from '@roll-bound/ui/components/button';

type AddLinkButtonProps = {
  href: string;
  /** What it adds and says: "Add camera". */
  label: string;
  /** For a list that returns focus here, such as after a delete. */
  id?: string;
};

/** The main action of a list screen: a link to its Add screen. */
export function AddLinkButton({ href, label, id }: AddLinkButtonProps) {
  return (
    <Button id={id} nativeButton={false} render={<Link href={href} />}>
      <IconPlus data-icon="inline-start" />
      {label}
    </Button>
  );
}
