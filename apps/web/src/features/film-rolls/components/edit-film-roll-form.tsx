'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';

import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import { FilmRollForm } from '#/features/film-rolls/components/film-roll-form';
import {
  type RollFormSlots,
  useRoll,
} from '#/features/film-rolls/hooks/use-film-rolls';

import { isNotFound } from '#/shared/lib/api-client';

export function EditFilmRollForm({
  id,
  ...props
}: {
  id: string;
  filmStockId?: string;
  resumeRoll?: boolean;
} & RollFormSlots) {
  const translate = useTranslations('filmRolls.details');
  const query = useRoll(id);
  if (query.data) {
    return <FilmRollForm existing={query.data} {...props} />;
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
