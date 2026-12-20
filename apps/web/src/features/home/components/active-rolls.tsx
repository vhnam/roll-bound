import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useId, type ReactNode } from 'react';

import type { FilmRoll } from '@roll-bound/contracts';
import { todayIsoDate } from '@roll-bound/ui/lib/date';

import { daysSince } from '#/features/home/lib/days-since';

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
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2 id={headingId} className="font-heading text-lg">
        {title}
      </h2>
      <ul className="divide-y rounded-lg border">
        {rolls.map((roll) => (
          <li key={roll.id} className="flex flex-col gap-1 p-4">
            <Link
              href={`/film/rolls/${roll.id}`}
              className="self-start font-medium underline-offset-4 hover:underline focus-visible:underline"
            >
              {filmRollTitle(roll, labels)}{' '}
              <span className="font-mono text-xs text-muted-foreground">
                {roll.shortId}
              </span>
            </Link>
            <p className="text-sm text-muted-foreground">{details(roll)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** What is in a camera, and what is still at the lab. */
export function ActiveRolls({ rolls }: { rolls: FilmRoll[] }) {
  const translate = useTranslations('home');
  const statusLabels = useRollStatusLabels();
  const today = todayIsoDate();
  return (
    <>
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
    </>
  );
}
