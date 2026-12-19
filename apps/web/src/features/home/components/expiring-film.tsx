import { useTranslations } from 'next-intl';
import Link from 'next/link';

import type { FilmRoll } from '@roll-bound/contracts';

import {
  expiryLabel,
  groupExpiringSoon,
} from '#/features/film-rolls/lib/film-roll-inventory';

import { filmRollTitle } from '#/shared/lib/film-roll-title';

export function ExpiringFilm({ rolls }: { rolls: FilmRoll[] }) {
  const translate = useTranslations('home');
  const groups = groupExpiringSoon(rolls);
  if (groups.length === 0) return null;
  return (
    <section aria-labelledby="expiring-film" className="flex flex-col gap-3">
      <h2 id="expiring-film" className="font-heading text-lg">
        {translate('expiringTitle')}
      </h2>
      <ul className="divide-y rounded-lg border">
        {groups.map(({ roll, count, earliest }) => (
          <li key={`${roll.filmStockId}:${roll.format}`}>
            <Link
              href={`/film/rolls?${new URLSearchParams({
                stock: roll.filmStockId,
                format: roll.format,
                expiry: 'expiresSoon',
              })}`}
              className="flex justify-between gap-4 p-4 outline-none hover:bg-primary/5 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="font-medium">{filmRollTitle(roll)}</span>{' '}
              <span className="text-muted-foreground">
                {translate('expiringGroup', {
                  count,
                  // Every qualifying roll has a month, so there is always a date.
                  date: expiryLabel(earliest!, ''),
                })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
