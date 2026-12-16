'use client';

import Link from 'next/link';
import type { ComponentType } from 'react';
import type { UseFormReturn } from 'react-hook-form';

import type { FilmRoll } from '@roll-bound/contracts';
import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import { FilmRollForm } from '#/features/film-rolls/components/film-roll-form';
import type { RollFormValues } from '#/features/film-rolls/hooks/use-film-rolls';
import { useRoll } from '#/features/film-rolls/hooks/use-film-rolls';

import { isNotFound } from '#/shared/lib/api-client';

export function EditFilmRollForm({
  id,
  filmStockId,
  resumeRoll,
  Scans,
}: {
  id: string;
  filmStockId?: string;
  resumeRoll?: boolean;
  Scans?: ComponentType<{
    form: UseFormReturn<RollFormValues>;
    roll: FilmRoll;
    saveDraft: (index: number) => boolean;
  }>;
}) {
  const query = useRoll(id);
  if (query.data) {
    return (
      <FilmRollForm
        existing={query.data}
        filmStockId={filmStockId}
        resumeRoll={resumeRoll}
        Scans={Scans}
      />
    );
  }
  if (query.isPending) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading the film roll"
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
          {isMissing
            ? 'This film roll was not found. It may have been deleted.'
            : "Couldn't load this film roll."}
        </AlertDescription>
        <AlertAction>
          {!isMissing && (
            <Button
              variant="outline"
              size="sm"
              disabled={query.isRefetching}
              onClick={() => void query.refetch()}
            >
              {query.isRefetching ? 'Retrying…' : 'Retry'}
            </Button>
          )}
          <Link
            href="/film/rolls"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Back to film rolls
          </Link>
        </AlertAction>
      </Alert>
    </div>
  );
}
