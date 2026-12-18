'use client';

import Link from 'next/link';
import type { ComponentType } from 'react';

import type { FilmFormat, FilmRoll } from '@roll-bound/contracts';
import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Badge } from '@roll-bound/ui/components/badge';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import { ArchivedStockBadge } from '#/features/film-rolls/components/archived-stock-badge';
import { FilmRollDelete } from '#/features/film-rolls/components/film-roll-delete';
import {
  FilmRollDiscardButton,
  FilmRollDiscardPanel,
} from '#/features/film-rolls/components/film-roll-discard';
import {
  FilmRollLoadingButton,
  FilmRollLoadingForm,
} from '#/features/film-rolls/components/film-roll-loading';
import { useFilmRollDiscard } from '#/features/film-rolls/hooks/use-film-roll-discard';
import { useFilmRollLoading } from '#/features/film-rolls/hooks/use-film-roll-loading';
import { useRoll } from '#/features/film-rolls/hooks/use-film-rolls';
import {
  expiryLabel,
  expiryStatus,
} from '#/features/film-rolls/lib/film-roll-inventory';

import {
  DetailsCard,
  DetailsList,
  formatDate,
  formatPrice,
} from '#/shared/components/details-card';
import { LazyRichTextView } from '#/shared/components/lazy-rich-text-view';
import { FILM_FORMAT_LABELS } from '#/shared/constants/film-format-labels';
import { ROLL_STATUS_LABELS } from '#/shared/constants/roll-status-labels';
import { SCAN_METHOD_LABELS } from '#/shared/constants/scan-method-labels';
import { useDocumentTitle } from '#/shared/hooks/use-document-title';
import { isNotFound } from '#/shared/lib/api-client';
import { filmRollTitle } from '#/shared/lib/film-roll-title';

const STATUS_VARIANTS = {
  inStock: 'secondary',
  loaded: 'default',
  exposed: 'default',
  sentToLab: 'secondary',
  developed: 'outline',
  discarded: 'destructive',
} as const;

export function FilmRollDetails({
  id,
  Development,
}: {
  id: string;
  Development?: ComponentType<{ roll: FilmRoll }>;
}) {
  const query = useRoll(id);
  const roll = query.data;
  useDocumentTitle(roll ? filmRollTitle(roll) : null);

  if (!roll) {
    if (query.isPending) {
      return (
        <div
          role="status"
          aria-busy="true"
          aria-label="Loading the film roll"
          className="flex flex-col gap-4 p-8"
        >
          <Skeleton className="h-8 w-80" />
          <Skeleton className="h-48 w-full" />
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

  return <LoadedFilmRoll id={id} roll={roll} Development={Development} />;
}

function LoadedFilmRoll({
  id,
  roll,
  Development,
}: {
  id: string;
  roll: FilmRoll;
  Development?: ComponentType<{ roll: FilmRoll }>;
}) {
  const loading = useFilmRollLoading(roll);
  const discard = useFilmRollDiscard(roll);
  const expiry = expiryStatus(roll);
  const camera = loading.cameras.find(
    (item) => item.id === roll.loading?.cameraId
  );
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-4 border-b px-8 py-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-2">
            <h1 className="truncate font-heading text-2xl">
              {filmRollTitle(roll)}
            </h1>
            <Badge variant={STATUS_VARIANTS[roll.status]}>
              {ROLL_STATUS_LABELS[roll.status]}
            </Badge>
            <ArchivedStockBadge stock={roll.stock} />
            {roll.scans.length > 0 && (
              <Badge variant="outline">Digitized</Badge>
            )}
          </div>
          <p className="font-mono text-muted-foreground">{roll.shortId}</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          <FilmRollDelete roll={roll} leaveAfter />
          <FilmRollDiscardButton discard={discard} />
          <FilmRollLoadingButton roll={roll} loading={loading} />
          <Button
            nativeButton={false}
            render={<Link href={`/film/rolls/${id}/edit`} />}
          >
            Edit
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-6 p-8">
        <FilmRollLoadingForm roll={roll} loading={loading} />
        <FilmRollDiscardPanel discard={discard} />
        {Development && <Development roll={roll} />}

        <DetailsCard title="Roll">
          <DetailsList
            rows={[
              [
                'Film stock',
                <Link
                  key="stock"
                  className="underline"
                  href={`/film/stocks/${roll.stock.id}`}
                >
                  {roll.stock.brand} {roll.stock.name}
                </Link>,
              ],
              ['Exposure capacity', roll.exposureCapacity],
              ['Shooting ISO', roll.shootingIso],
              ['Development process', roll.process],
            ]}
          />
        </DetailsCard>

        <DetailsCard title="Development">
          <DetailsList
            rows={[
              [
                'Development by',
                roll.selfDeveloped ? 'Self-developed' : roll.developmentLabName,
              ],
              [
                'Submission date',
                roll.submissionDate && formatDate(roll.submissionDate),
              ],
              ['Push/pull', roll.pushPull],
              ['Lab negative code', roll.negativeCode],
              ['Processing notes', roll.processingNotes],
              [
                'Developed date',
                roll.developedDate && formatDate(roll.developedDate),
              ],
              [
                'Processing cost',
                roll.processingCost && formatPrice(roll.processingCost),
              ],
            ]}
          />
        </DetailsCard>
        <DetailsCard title="Scans">
          <p>Scan history is recorded here; image files are not stored.</p>
          {roll.scans.length === 0 && <p>No scans have been recorded.</p>}
        </DetailsCard>
        {roll.scans.map((scan) => (
          <DetailsCard key={scan.id} title="Scan">
            <DetailsList
              rows={[
                ['Method', SCAN_METHOD_LABELS[scan.method]],
                [
                  'Provider',
                  scan.selfScanned
                    ? 'Self'
                    : scan.labName &&
                      `${scan.labName}${scan.labStatus === 'archived' ? ' (Archived)' : ''}`,
                ],
                [
                  'Scanner',
                  scan.scannerName &&
                    `${scan.scannerName}${scan.scannerStatus === 'archived' ? ' (Archived)' : ''}`,
                ],
                ['Date', scan.scanDate && formatDate(scan.scanDate)],
                ['Cost', scan.cost && formatPrice(scan.cost)],
                ['Notes', scan.notes],
              ]}
            />
          </DetailsCard>
        ))}
        <DetailsCard title="Purchase, expiry and notes">
          <DetailsList
            rows={[
              [
                'Date received',
                roll.receivedDate && formatDate(roll.receivedDate),
              ],
              ['Where you got it', roll.source],
              [
                'Price per roll',
                roll.purchasePrice && (
                  <span className="font-mono">
                    {formatPrice(roll.purchasePrice)}
                  </span>
                ),
              ],
              [
                'Expiry',
                <>
                  {expiryLabel(roll)}
                  {expiry === 'expired' && ' · Expired'}
                  {expiry === 'expiresSoon' && ' · Expires soon'}
                </>,
              ],
              [
                'Notes',
                roll.notes && (
                  <LazyRichTextView value={roll.notes} variant="notes" />
                ),
              ],
            ]}
          />
        </DetailsCard>

        {roll.loading && (
          <DetailsCard title="Loading">
            <DetailsList
              rows={[
                [
                  'Camera',
                  <Link
                    key="camera"
                    className="underline"
                    href={`/gear/cameras/${roll.loading.cameraId}`}
                  >
                    {roll.loading.cameraTitle}
                    {camera?.ownership === 'previouslyOwned' &&
                      ' (Previously owned)'}
                  </Link>,
                ],
                ['Recorded camera mount', roll.loading.cameraMountName],
                [
                  'Lens',
                  roll.loading.lensId && (
                    <Link
                      key="lens"
                      className="underline"
                      href={`/gear/lenses/${roll.loading.lensId}`}
                    >
                      {roll.loading.lensTitle}
                    </Link>
                  ),
                ],
                ['Recorded lens mount', roll.loading.lensMountName],
                [
                  'Recorded camera format',
                  FILM_FORMAT_LABELS[roll.loading.cameraFormat as FilmFormat] ??
                    roll.loading.cameraFormat,
                ],
                [
                  'Loaded date',
                  roll.loading.loadedDate &&
                    formatDate(roll.loading.loadedDate),
                ],
                [
                  'Unloaded date',
                  roll.loading.unloadedDate &&
                    formatDate(roll.loading.unloadedDate),
                ],
                [
                  'Exposed frames',
                  roll.loading.exposedFrames == null
                    ? null
                    : roll.exposureCapacity == null
                      ? roll.loading.exposedFrames
                      : `${roll.loading.exposedFrames} of ${roll.exposureCapacity}`,
                ],
                ['Shooting notes', roll.loading.shootingNotes],
              ]}
            />
          </DetailsCard>
        )}
      </div>
    </div>
  );
}
