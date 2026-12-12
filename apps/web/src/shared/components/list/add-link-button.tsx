import { IconPlus } from '@tabler/icons-react';
import Link from 'next/link';
import type { MouseEvent } from 'react';

import { Button } from '@roll-bound/ui/components/button';

type AddLinkButtonProps = {
  href: string;
  /** What it adds and says: "Add camera". */
  label: string;
  /** For a list that returns focus here, such as after a delete. */
  id?: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
};

/** The main action of a list screen: a link to its Add screen. */
export function AddLinkButton({
  href,
  label,
  id,
  onClick,
}: AddLinkButtonProps) {
  return (
    <Button
      id={id}
      nativeButton={false}
      render={<Link href={href} onClick={onClick} />}
    >
      <IconPlus data-icon="inline-start" />
      {label}
    </Button>
  );
}
