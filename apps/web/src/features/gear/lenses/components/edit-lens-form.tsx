'use client';

import { useQuery } from '@tanstack/react-query';

import { EditScreenState, gearTitle } from '#/features/gear/common';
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

  // Show cached values at once. The edit hook replaces them after the fresh read
  // only while the form is still clean.
  if (query.data && !isNotFound(query.error)) {
    return <EditLoadedLens lens={query.data} />;
  }

  return (
    <EditScreenState
      noun="lens"
      list={{ path: LENSES_PATH, label: 'Back to lenses' }}
      isLoading={query.isPending}
      error={query.error}
      isRetrying={query.isRefetching}
      onRetry={() => void query.refetch()}
    />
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
      subtitle={
        controller.saved.nickname
          ? `${controller.saved.brand} ${controller.saved.model}`
          : null
      }
      submitLabel="Save changes"
      controller={controller}
      cancelHref={lensDetailsPath(lens.id)}
    />
  );
}
