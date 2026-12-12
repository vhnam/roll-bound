'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';

import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import { gearTitle } from '#/features/gear/common';
import { LensForm } from '#/features/gear/lenses/components/lens-form';
import {
  LENSES_PATH,
  lensDetailsPath,
} from '#/features/gear/lenses/constants/lenses.constants';
import { useEditLensForm } from '#/features/gear/lenses/hooks/use-edit-lens-form';
import { type Lens, lensQuery } from '#/features/gear/lenses/queries';

import { useDocumentTitle } from '#/shared/hooks/use-document-title';
import { isNotFound } from '#/shared/lib/api-client';

type EditLensFormProps = { id: string };

/** The Edit lens screen: loads the lens, then shows the lens form filled in. */
export function EditLensForm({ id }: EditLensFormProps) {
  // Read once: a refetch must not replace what the photographer is typing.
  const query = useQuery({
    ...lensQuery(id),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  if (query.data) return <EditLoadedLens lens={query.data} />;

  if (query.isPending) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading the lens"
        className="flex flex-col gap-4 p-8"
      >
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="p-8">
      <Alert variant="destructive">
        <AlertDescription>
          {isNotFound(query.error)
            ? 'This lens was not found. It may have been deleted.'
            : "Couldn't load this lens."}
        </AlertDescription>
        <AlertAction>
          {isNotFound(query.error) ? (
            <Link
              href={LENSES_PATH}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Back to lenses
            </Link>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={query.isRefetching}
              onClick={() => void query.refetch()}
            >
              {query.isRefetching ? 'Retrying…' : 'Retry'}
            </Button>
          )}
        </AlertAction>
      </Alert>
    </div>
  );
}

type EditLoadedLensProps = { lens: Lens };

function EditLoadedLens({ lens }: EditLoadedLensProps) {
  const controller = useEditLensForm(lens);
  const heading = `Edit ${gearTitle(controller.saved)}`;
  useDocumentTitle(heading);

  return (
    <LensForm
      heading={heading}
      submitLabel="Save changes"
      controller={controller}
      cancelHref={lensDetailsPath(lens.id)}
    />
  );
}
