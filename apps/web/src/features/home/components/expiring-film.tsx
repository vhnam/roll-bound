import { useTranslations } from 'next-intl';
import Link from 'next/link';

import type { FilmRoll } from '@roll-bound/contracts';

import { ListFrame } from '#/shared/components/list/list-frame';
import { useLabels } from '#/shared/hooks/use-labels';
import { expiryLabel, groupExpiringSoon } from '#/shared/lib/film-roll-expiry';
import { filmRollTitle } from '#/shared/lib/film-roll-title';

export function ExpiringFilm({ rolls }: { rolls: FilmRoll[] }) {
  const translate = useTranslations('home');
  const labels = useLabels();
  const groups = groupExpiringSoon(rolls);
  if (groups.length === 0) return null;
  return (
    <section aria-labelledby="expiring-film">
      <ListFrame
        toolbar={
          <h2
            id="expiring-film"
            className="px-2 py-1 font-heading text-sm font-medium"
          >
            {translate('expiringTitle')}
          </h2>
        }
      >
        <ul className="divide-y">
          {groups.map(({ roll, count, earliest }) => (
            <li
              key={`${roll.filmStockId}:${roll.format}`}
              className="even:bg-muted/50"
            >
              <Link
                href={`/film/rolls?${new URLSearchParams({
                  stock: roll.filmStockId,
                  format: roll.format,
                  expiry: 'expiresSoon',
                })}`}
                className="flex flex-wrap justify-between gap-x-4 gap-y-1 px-4 py-3 outline-none hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              >
                <span className="font-medium">
                  {filmRollTitle(roll, labels)}
                </span>{' '}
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
      </ListFrame>
    </section>
  );
}
