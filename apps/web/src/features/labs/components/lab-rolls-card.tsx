import Link from 'next/link';

import { Button } from '@roll-bound/ui/components/button';

import { useOwnRolls } from '#/features/labs/hooks/use-own-rolls';
import { rollsAtLab } from '#/features/labs/lib/lab-rolls';

import { DetailsCard } from '#/shared/components/details-card';
import { ROLL_STATUS_LABELS } from '#/shared/constants/roll-status-labels';
import { filmRollTitle } from '#/shared/lib/film-roll-title';

export function LabRollsCard({ labId }: { labId: string }) {
  const rolls = useOwnRolls();
  const entries = rollsAtLab(rolls.data ?? [], labId);
  return (
    <DetailsCard title="Your rolls at this lab">
      {rolls.isPending && <p>Loading your rolls…</p>}
      {rolls.isError && (
        <p role="alert">
          Couldn't load your rolls.{' '}
          <Button variant="link" onClick={() => void rolls.refetch()}>
            Retry
          </Button>
        </p>
      )}
      {rolls.data && entries.length === 0 && <p>No rolls name this lab.</p>}
      {entries.length > 0 && (
        <ul className="flex flex-col gap-2">
          {entries.map(({ roll, role }) => (
            <li key={roll.id} className="flex flex-wrap items-center gap-3">
              <Link
                href={`/film/rolls/${roll.id}`}
                className="underline underline-offset-4"
              >
                {filmRollTitle(roll)} ({roll.shortId})
              </Link>
              <span>{ROLL_STATUS_LABELS[roll.status]}</span>
              <span className="text-muted-foreground">{role}</span>
            </li>
          ))}
        </ul>
      )}
    </DetailsCard>
  );
}
