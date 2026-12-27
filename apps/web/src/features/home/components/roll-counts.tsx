import { useFormatter } from 'next-intl';
import Link from 'next/link';

import type { FilmRoll } from '@roll-bound/contracts';

import { useRollStatusLabels } from '#/shared/hooks/use-roll-status-labels';

/** The statuses that can still need the photographer. In stock is the inventory's default tab. */
const ACTIVE_TABS = [
  { status: 'inStock', href: '/film/rolls' },
  { status: 'loaded', href: '/film/rolls?status=loaded' },
  { status: 'exposed', href: '/film/rolls?status=exposed' },
  { status: 'sentToLab', href: '/film/rolls?status=sentToLab' },
] as const;

export function RollCounts({ rolls }: { rolls: FilmRoll[] }) {
  const statusLabels = useRollStatusLabels();
  const format = useFormatter();
  return (
    <ul className="grid grid-cols-4 divide-x border bg-card">
      {ACTIVE_TABS.map(({ status, href }) => (
        <li key={status}>
          <Link
            href={href}
            className="flex flex-col gap-1 p-4 outline-none hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <span className="text-muted-foreground">
              {statusLabels[status]}
            </span>{' '}
            <span className="font-heading text-2xl tabular-nums">
              {format.number(
                rolls.filter((roll) => roll.status === status).length
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
