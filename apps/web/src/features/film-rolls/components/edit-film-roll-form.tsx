'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';

import type { FilmRoll } from '@roll-bound/contracts';
import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import { FilmRollDelete } from '#/features/film-rolls/components/film-roll-delete';
import { FilmRollForm } from '#/features/film-rolls/components/film-roll-form';
import { useEditRollForm } from '#/features/film-rolls/hooks/use-edit-roll-form';
import { useRoll } from '#/features/film-rolls/hooks/use-film-rolls';
import type { RollFormSlots } from '#/features/film-rolls/hooks/use-roll-fields';

import { isNotFound } from '#/shared/lib/api-client';

function LoadedRollForm({
  roll,
  ...slots
}: { roll: FilmRoll } & RollFormSlots) {
  const translate = useTranslations('filmRolls.form');
  const controller = useEditRollForm(roll);
  return (
    <FilmRollForm
      heading={translate('editTitle')}
      submitLabel={translate('saveChanges')}
      controller={controller}
      cancelHref={`/film/rolls/${roll.id}`}
      actions={<FilmRollDelete roll={roll} leaveAfter />}
      {...slots}
    />
  );
}

export function EditFilmRollForm({
  id,
  Scans,
  LabField,
}: {
  id: string;
  filmStockId?: string;
} & RollFormSlots) {
  const translate = useTranslations('filmRolls.details');
  const query = useRoll(id);
  if (query.data) {
    return (
      <LoadedRollForm roll={query.data} Scans={Scans} LabField={LabField} />
    );
  }
  if (query.isPending) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={translate('loading')}
        className="flex flex-col gap-4 p-8"
      >
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  const isMissing = isNotFound(query.error);
  return (
    <div className="p-8">
      <Alert variant="destructive">
        <AlertDescription>
          {isMissing ? translate('notFound') : translate('loadFailed')}
        </AlertDescription>
        <AlertAction>
          {!isMissing && (
            <Button
              variant="outline"
              size="sm"
              disabled={query.isRefetching}
              onClick={() => void query.refetch()}
            >
              {query.isRefetching ? translate('retrying') : translate('retry')}
            </Button>
          )}
          <Link
            href="/film/rolls"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            {translate('back')}
          </Link>
        </AlertAction>
      </Alert>
    </div>
  );
}
