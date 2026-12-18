'use client';

import { IconBuildingStore } from '@tabler/icons-react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';

import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Badge } from '@roll-bound/ui/components/badge';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import { LabNotes } from '#/features/labs/components/lab-notes';
import { LabRollsCard } from '#/features/labs/components/lab-rolls-card';
import {
  LABS_PATH,
  OPERATING_STATUS_LABELS,
  SERVICE_ANSWER_LABELS,
  confirmedListLabel,
  countryName,
  labEditPath,
} from '#/features/labs/constants/labs.constants';
import { useLabPreference } from '#/features/labs/hooks/use-lab-preference';
import { useLabStatus } from '#/features/labs/hooks/use-lab-status';
import {
  useLabWorkspace,
  workspaceLabQuery,
} from '#/features/labs/hooks/use-lab-workspace';
import type { ListedLab } from '#/features/labs/lib/lab-inventory';

import {
  CatalogStatusBadge,
  CatalogStatusButton,
} from '#/shared/components/catalog/catalog-status';
import { DetailsCard, DetailsList } from '#/shared/components/details-card';
import { FavoriteButton } from '#/shared/components/favorite-button';
import { LazyRichTextView } from '#/shared/components/lazy-rich-text-view';
import { STILL_FILM_FORMAT_LABELS } from '#/shared/constants/film-format-labels';
import { FILM_PROCESS_LABELS } from '#/shared/constants/film-process-labels';
import { useDocumentTitle } from '#/shared/hooks/use-document-title';
import { isNotFound } from '#/shared/lib/api-client';

export function LabDetails({ id }: { id: string }) {
  const query = useQuery(workspaceLabQuery(useLabWorkspace(), id));
  useDocumentTitle(query.data?.name ?? null);

  if (query.data) return <LoadedLabDetails lab={query.data} />;
  if (query.isPending) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading the lab"
        className="flex flex-col gap-4 p-8"
      >
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }
  if (isNotFound(query.error)) {
    return (
      <div className="p-8">
        <Alert>
          <IconBuildingStore aria-hidden />
          <AlertDescription>
            Lab not found. This lab is unavailable or the link is wrong.
          </AlertDescription>
          <AlertAction>
            <Link
              href={LABS_PATH}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Back to labs
            </Link>
          </AlertAction>
        </Alert>
      </div>
    );
  }
  return (
    <div className="p-8">
      <Alert variant="destructive">
        <AlertDescription>Couldn't load this lab.</AlertDescription>
        <AlertAction>
          <Button
            variant="outline"
            size="sm"
            disabled={query.isRefetching}
            onClick={() => void query.refetch()}
          >
            {query.isRefetching ? 'Retrying…' : 'Retry'}
          </Button>
        </AlertAction>
      </Alert>
    </div>
  );
}

const link = (href: string) => (
  <a
    key={href}
    href={href}
    target="_blank"
    rel="noreferrer"
    className="underline underline-offset-4"
  >
    {href}
  </a>
);

function LoadedLabDetails({ lab }: { lab: ListedLab }) {
  const actions = useLabStatus();
  const preference = useLabPreference();
  // Stars and notes belong to the caller, so the admin catalog has none.
  const hasPreference = useLabWorkspace().rules.scope === 'personal';
  const isPersonal = lab.scope === 'personal';

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-4 border-b px-8 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="truncate font-heading text-2xl">{lab.name}</h1>
          <Badge variant={isPersonal ? 'secondary' : 'outline'}>
            {isPersonal ? 'Mine' : 'Catalog'}
          </Badge>
          {lab.operatingStatus === 'permanentlyClosed' && (
            <Badge variant="outline">
              {OPERATING_STATUS_LABELS.permanentlyClosed}
            </Badge>
          )}
          <CatalogStatusBadge status={lab.status} />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {hasPreference && (
            <FavoriteButton
              name={lab.name}
              favorite={preference.favorite(lab)}
              isSaving={preference.isStarring(lab.id)}
              isDisabled={preference.isStarring(lab.id)}
              onToggle={() => void preference.toggleFavorite(lab)}
            />
          )}
          {isPersonal && (
            <CatalogStatusButton
              status={lab.status}
              isPending={actions.isPending(lab.id)}
              onClick={() => actions.changeStatus(lab)}
            />
          )}
          <Link
            href={LABS_PATH}
            className={buttonVariants({ variant: 'outline' })}
          >
            Back to labs
          </Link>
          {actions.isUnconfirmed(lab.id) && (
            <Button
              variant="outline"
              onClick={() => actions.checkAgain(lab.id)}
            >
              Check again
            </Button>
          )}
          {isPersonal && lab.status === 'active' && (
            <Link
              href={labEditPath(lab.id)}
              // As wide as Archive, so the main action is the easy one to hit.
              className={buttonVariants({ className: 'min-w-28' })}
            >
              Edit
            </Link>
          )}
        </div>
      </div>
      {lab.status === 'archived' && (
        <p className="border-b px-8 py-3 text-sm text-muted-foreground">
          {isPersonal ? 'You archived this lab.' : 'This lab was archived.'}
        </p>
      )}
      <div className="flex flex-col gap-6 p-8">
        <DetailsCard title="Lab">
          <DetailsList
            rows={[
              ['Name', lab.name],
              [
                'Description',
                lab.description && <LazyRichTextView value={lab.description} />,
              ],
              ['Address', lab.address],
              ['City', lab.city],
              ['Country', lab.country && countryName(lab.country)],
              ['Website', lab.website && link(lab.website)],
              [
                'Email',
                lab.email && (
                  <a
                    href={`mailto:${lab.email}`}
                    className="underline underline-offset-4"
                  >
                    {lab.email}
                  </a>
                ),
              ],
              ['Phone', lab.phone],
              [
                'Social links',
                lab.socialLinks.length > 0 ? (
                  <div className="flex flex-col gap-1">
                    {lab.socialLinks.map(link)}
                  </div>
                ) : null,
              ],
              [
                'Operating status',
                OPERATING_STATUS_LABELS[lab.operatingStatus],
              ],
              ['Source', isPersonal ? 'Mine' : 'Catalog'],
            ]}
          />
        </DetailsCard>
        <DetailsCard title="Services">
          <DetailsList
            rows={[
              [
                'Film formats',
                confirmedListLabel(lab.filmFormats, STILL_FILM_FORMAT_LABELS),
              ],
              [
                'Development',
                confirmedListLabel(
                  lab.developmentProcesses,
                  FILM_PROCESS_LABELS
                ),
              ],
              ['Push/pull', SERVICE_ANSWER_LABELS[lab.pushPull]],
              ['Scanning', SERVICE_ANSWER_LABELS[lab.scanning]],
              [
                'Scanner models',
                lab.scanners
                  .map(
                    (scanner) =>
                      `${scanner.name}${scanner.status === 'archived' ? ' (Archived)' : ''}${scanner.id === lab.defaultScannerId ? ' (Default)' : ''}`
                  )
                  .join(', ') || null,
              ],
              ['Additional services', lab.additionalServices],
              [
                'Service notes',
                lab.serviceNotes && (
                  <p className="whitespace-pre-line">{lab.serviceNotes}</p>
                ),
              ],
            ]}
          />
        </DetailsCard>
        {hasPreference && <LabNotes lab={lab} />}
        {hasPreference && <LabRollsCard labId={lab.id} />}
      </div>
    </div>
  );
}
