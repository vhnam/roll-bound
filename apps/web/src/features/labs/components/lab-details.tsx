'use client';

import { IconBuildingStore } from '@tabler/icons-react';
import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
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
import { useDocumentTitle } from '#/shared/hooks/use-document-title';
import { useLabels } from '#/shared/hooks/use-labels';
import { isNotFound } from '#/shared/lib/api-client';

export function LabDetails({ id }: { id: string }) {
  const translate = useTranslations('labDetails');
  const labsText = useTranslations('labs');
  const query = useQuery(workspaceLabQuery(useLabWorkspace(), id));
  useDocumentTitle(query.data?.name ?? null);

  if (query.data) return <LoadedLabDetails lab={query.data} />;
  if (query.isPending) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={labsText('loadingOne')}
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
          <AlertDescription>{translate('notFound')}</AlertDescription>
          <AlertAction>
            <Link
              href={LABS_PATH}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              {labsText('back')}
            </Link>
          </AlertAction>
        </Alert>
      </div>
    );
  }
  return (
    <div className="p-8">
      <Alert variant="destructive">
        <AlertDescription>{labsText('loadOneFailed')}</AlertDescription>
        <AlertAction>
          <Button
            variant="outline"
            size="sm"
            disabled={query.isRefetching}
            onClick={() => void query.refetch()}
          >
            {query.isRefetching ? labsText('retrying') : labsText('retry')}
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
  const translate = useTranslations('labDetails');
  const labsText = useTranslations('labs');
  const labels = useLabels();
  const locale = useLocale();
  const notRecorded = labsText('notRecorded');
  const answer = (value: 'yes' | 'no' | 'unknown') =>
    value === 'unknown'
      ? notRecorded
      : labsText(value === 'yes' ? 'answerYes' : 'answerNo');
  const confirmedList = (
    values: readonly string[] | null,
    label: (code: never) => string
  ) =>
    values
      ? values.map((value) => label(value as never)).join(', ')
      : notRecorded;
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
            {isPersonal ? labsText('mine') : translate('catalog')}
          </Badge>
          {lab.operatingStatus === 'permanentlyClosed' && (
            <Badge variant="destructive">
              {labsText('operating.permanentlyClosed')}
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
            {labsText('back')}
          </Link>
          {actions.isUnconfirmed(lab.id) && (
            <Button
              variant="outline"
              onClick={() => actions.checkAgain(lab.id)}
            >
              {labsText('checkAgain')}
            </Button>
          )}
          {isPersonal && lab.status === 'active' && (
            <Link
              href={labEditPath(lab.id)}
              // As wide as Archive, so the main action is the easy one to hit.
              className={buttonVariants({ className: 'min-w-28' })}
            >
              {labsText('editAction')}
            </Link>
          )}
        </div>
      </div>
      {lab.status === 'archived' && (
        <p className="border-b px-8 py-3 text-sm text-muted-foreground">
          {isPersonal ? translate('youArchived') : translate('wasArchived')}
        </p>
      )}
      <div className="flex flex-col gap-6 p-8">
        <DetailsCard title={labsText('sectionLab')}>
          <DetailsList
            rows={[
              [labsText('name'), lab.name],
              [
                translate('description'),
                lab.description && <LazyRichTextView value={lab.description} />,
              ],
              [translate('address'), lab.address],
              [translate('city'), lab.city],
              [
                translate('country'),
                lab.country && countryName(lab.country, locale),
              ],
              [translate('website'), lab.website && link(lab.website)],
              [
                translate('email'),
                lab.email && (
                  <a
                    href={`mailto:${lab.email}`}
                    className="underline underline-offset-4"
                  >
                    {lab.email}
                  </a>
                ),
              ],
              [translate('phone'), lab.phone],
              [
                translate('socialLinks'),
                lab.socialLinks.length > 0 ? (
                  <div className="flex flex-col gap-1">
                    {lab.socialLinks.map(link)}
                  </div>
                ) : null,
              ],
              [
                labsText('operatingStatus'),
                labsText(`operating.${lab.operatingStatus}`),
              ],
              [
                translate('source'),
                isPersonal ? labsText('mine') : translate('catalog'),
              ],
            ]}
          />
        </DetailsCard>
        <DetailsCard title={translate('servicesTitle')}>
          <DetailsList
            rows={[
              [
                translate('filmFormats'),
                confirmedList(lab.filmFormats, labels.stillFormat),
              ],
              [
                translate('development'),
                confirmedList(lab.developmentProcesses, labels.process),
              ],
              [labsText('pushPull'), answer(lab.pushPull)],
              [labsText('scanning'), answer(lab.scanning)],
              [
                translate('scannerModels'),
                lab.scanners
                  .map(
                    (scanner) =>
                      `${scanner.name}${scanner.status === 'archived' ? ` (${labsText('archived')})` : ''}${scanner.id === lab.defaultScannerId ? ` (${labsText('default')})` : ''}`
                  )
                  .join(', ') || null,
              ],
              [translate('additionalServices'), lab.additionalServices],
              [
                translate('serviceNotes'),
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
