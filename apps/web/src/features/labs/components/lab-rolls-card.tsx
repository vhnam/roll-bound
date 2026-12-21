import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { Button } from '@roll-bound/ui/components/button';

import { useOwnRolls } from '#/features/labs/hooks/use-own-rolls';
import { rollsAtLab } from '#/features/labs/lib/lab-rolls';

import { DetailsCard } from '#/shared/components/details-card';
import { useLabels } from '#/shared/hooks/use-labels';
import { useRollStatusLabels } from '#/shared/hooks/use-roll-status-labels';
import { filmRollTitle } from '#/shared/lib/film-roll-title';

export function LabRollsCard({ labId }: { labId: string }) {
  const translate = useTranslations('labDetails.rolls');
  const labels = useLabels();
  const statusLabels = useRollStatusLabels();
  const rolls = useOwnRolls();
  const entries = rollsAtLab(rolls.data ?? [], labId);
  return (
    <DetailsCard title={translate('title')}>
      {rolls.isPending && <p>{translate('loading')}</p>}
      {rolls.isError && (
        <p role="alert">
          {translate('loadFailed')}{' '}
          <Button variant="link" onClick={() => void rolls.refetch()}>
            {translate('retry')}
          </Button>
        </p>
      )}
      {rolls.data && entries.length === 0 && <p>{translate('none')}</p>}
      {entries.length > 0 && (
        <ul className="flex flex-col gap-2">
          {entries.map(({ roll, role }) => (
            <li key={roll.id} className="flex flex-wrap items-center gap-3">
              <Link
                href={`/film/rolls/${roll.id}`}
                className="underline underline-offset-4"
              >
                {filmRollTitle(roll, labels)} ({roll.shortId})
              </Link>
              <span>{statusLabels[roll.status]}</span>
              <span className="text-muted-foreground">
                {translate(`role.${role}`)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </DetailsCard>
  );
}
