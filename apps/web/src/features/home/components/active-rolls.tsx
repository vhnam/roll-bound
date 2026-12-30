import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useId, type ReactNode } from 'react';

import type { FilmRoll } from '@roll-bound/contracts';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import { daysSince } from '#/features/home/lib/days-since';

import { ListFrame } from '#/shared/components/list/list-frame';
import { useLabels } from '#/shared/hooks/use-labels';
import { useRollStatusLabels } from '#/shared/hooks/use-roll-status-labels';
import { filmRollTitle } from '#/shared/lib/film-roll-title';

function RollSection({
  title,
  rolls,
  details,
}: {
  title: string;
  rolls: FilmRoll[];
  details: (roll: FilmRoll) => ReactNode;
}) {
  const headingId = useId();
  const labels = useLabels();
  if (rolls.length === 0) return null;
  return (
    <section aria-labelledby={headingId}>
      <ListFrame
        toolbar={
          <h2
            id={headingId}
            className="px-2 py-1 font-heading text-sm font-medium"
          >
            {title}
          </h2>
        }
      >
        <ul className="divide-y">
          {rolls.map((roll) => (
            // The link's overlay makes the whole row open the roll.
            <li
              key={roll.id}
              className="relative flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 even:bg-muted/50 has-[a:hover]:bg-primary/5"
            >
              <Link
                href={`/film/rolls/${roll.id}`}
                className="font-medium outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
              >
                {filmRollTitle(roll, labels)}{' '}
                <span className="font-mono font-normal text-muted-foreground">
                  {roll.shortId}
                </span>
              </Link>
              <p className="text-muted-foreground">{details(roll)}</p>
            </li>
          ))}
        </ul>
      </ListFrame>
    </section>
  );
}

/** What is in a camera, and what is still at the lab. */
export function ActiveRolls({ rolls }: { rolls: FilmRoll[] }) {
  const translate = useTranslations('home');
  const statusLabels = useRollStatusLabels();
  const today = todayIsoDate();
  return (
    // Side by side; a lone section takes the row, and none leaves no gap.
    <div className="grid grid-cols-2 items-start gap-6 *:only:col-span-2 empty:hidden">
      <RollSection
        title={statusLabels.loaded}
        rolls={rolls.filter((roll) => roll.status === 'loaded')}
        details={(roll) =>
          [
            roll.loading?.cameraTitle || translate('cameraNotRecorded'),
            roll.shootingIso
              ? translate('shootingIso', { iso: String(roll.shootingIso) })
              : translate('shootingIsoNotRecorded'),
          ].join(' · ')
        }
      />
      <RollSection
        title={statusLabels.sentToLab}
        rolls={rolls.filter((roll) => roll.status === 'sentToLab')}
        details={(roll) => {
          const days = daysSince(roll.submissionDate, today);
          return [
            roll.selfDeveloped
              ? translate('selfDeveloped')
              : (roll.developmentLabName ?? translate('labNotRecorded')),
            !roll.submissionDate && translate('submissionDateNotRecorded'),
            days !== null && translate('daysAtLab', { days }),
          ]
            .filter(Boolean)
            .join(' · ');
        }}
      />
    </div>
  );
}
