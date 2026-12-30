'use client';

import { useTranslations } from 'next-intl';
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
import { FilmRollLenses } from '#/features/film-rolls/components/film-roll-lens';
import {
  FilmRollLoadingButton,
  FilmRollLoadingForm,
} from '#/features/film-rolls/components/film-roll-loading';
import { useFilmRollDiscard } from '#/features/film-rolls/hooks/use-film-roll-discard';
import { useFilmRollLoading } from '#/features/film-rolls/hooks/use-film-roll-loading';
import { useRoll } from '#/features/film-rolls/hooks/use-film-rolls';

import {
  DetailsCard,
  DetailsList,
  useFormatPrice,
  useFormatDate,
} from '#/shared/components/details-card';
import { LazyRichTextView } from '#/shared/components/lazy-rich-text-view';
import { ROLL_STATUS_VARIANTS } from '#/shared/constants/roll-status-variants';
import { useDocumentTitle } from '#/shared/hooks/use-document-title';
import { useFilmFormatLabels } from '#/shared/hooks/use-film-format-labels';
import { useLabels } from '#/shared/hooks/use-labels';
import { useRollStatusLabels } from '#/shared/hooks/use-roll-status-labels';
import { isNotFound } from '#/shared/lib/api-client';
import { expiryLabel, expiryStatus } from '#/shared/lib/film-roll-expiry';
import { filmRollTitle } from '#/shared/lib/film-roll-title';

export function FilmRollDetails({
  id,
  Development,
  Receipts,
}: {
  id: string;
  Development?: ComponentType<{ roll: FilmRoll }>;
  Receipts?: ComponentType<{ roll: FilmRoll }>;
}) {
  const translate = useTranslations('filmRolls.details');
  const labels = useLabels();
  const query = useRoll(id);
  const roll = query.data;
  useDocumentTitle(roll ? filmRollTitle(roll, labels) : null);

  if (!roll) {
    if (query.isPending) {
      return (
        <div
          role="status"
          aria-busy="true"
          aria-label={translate('loading')}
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
                {query.isRefetching
                  ? translate('retrying')
                  : translate('retry')}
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

  return (
    <LoadedFilmRoll
      id={id}
      roll={roll}
      Development={Development}
      Receipts={Receipts}
    />
  );
}

function LoadedFilmRoll({
  id,
  roll,
  Development,
  Receipts,
}: {
  id: string;
  roll: FilmRoll;
  Development?: ComponentType<{ roll: FilmRoll }>;
  Receipts?: ComponentType<{ roll: FilmRoll }>;
}) {
  const translate = useTranslations('filmRolls.details');
  const labels = useLabels();
  const statusLabels = useRollStatusLabels();
  const formatLabels = useFilmFormatLabels();
  const formatDate = useFormatDate();
  const formatPrice = useFormatPrice();
  const loading = useFilmRollLoading(roll);
  const discard = useFilmRollDiscard(roll);
  const expiry = expiryStatus(roll);
  const withArchived = (name: string, status: string | null) =>
    status === 'archived' ? `${name} (${translate('archived')})` : name;
  const camera = loading.cameras.find(
    (item) => item.id === roll.loading?.cameraId
  );
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-4 border-b px-8 py-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-2">
            <h1 className="truncate font-heading text-2xl">
              {filmRollTitle(roll, labels)}
            </h1>
            <Badge variant={ROLL_STATUS_VARIANTS[roll.status]}>
              {statusLabels[roll.status]}
            </Badge>
            <ArchivedStockBadge stock={roll.stock} />
            {roll.scans.length > 0 && (
              <Badge variant="outline">{translate('digitized')}</Badge>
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
            {translate('edit')}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-6 p-8">
        <FilmRollLoadingForm roll={roll} loading={loading} />
        <FilmRollDiscardPanel discard={discard} />
        {Development && <Development roll={roll} />}

        <DetailsCard title={translate('roll')}>
          <DetailsList
            rows={[
              [
                translate('filmStock'),
                <Link
                  key="stock"
                  className="underline"
                  href={`/film/stocks/${roll.stock.id}`}
                >
                  {roll.stock.brand} {roll.stock.name}
                </Link>,
              ],
              [translate('exposureCapacity'), roll.exposureCapacity],
              [translate('shootingIso'), roll.shootingIso],
              [
                translate('process'),
                roll.process && labels.process(roll.process),
              ],
            ]}
          />
        </DetailsCard>

        <DetailsCard title={translate('development')}>
          <DetailsList
            rows={[
              [
                translate('developmentBy'),
                roll.selfDeveloped
                  ? translate('selfDeveloped')
                  : roll.developmentLabName,
              ],
              [
                translate('submissionDate'),
                roll.submissionDate && formatDate(roll.submissionDate),
              ],
              [translate('pushPull'), roll.pushPull],
              [translate('negativeCode'), roll.negativeCode],
              [
                translate('processingNotes'),
                roll.processingNotes && (
                  <LazyRichTextView
                    value={roll.processingNotes}
                    variant="notes"
                  />
                ),
              ],
              [
                translate('developedDate'),
                roll.developedDate && formatDate(roll.developedDate),
              ],
              [
                translate('processingCost'),
                roll.processingCost && formatPrice(roll.processingCost),
              ],
            ]}
          />
        </DetailsCard>
        <DetailsCard title={translate('scans')}>
          <p>{translate('scansNote')}</p>
          {roll.scans.length === 0 && <p>{translate('noScans')}</p>}
        </DetailsCard>
        {roll.scans.map((scan) => (
          <DetailsCard key={scan.id} title={translate('scan')}>
            <DetailsList
              rows={[
                [translate('method'), labels.scanMethod(scan.method)],
                [
                  translate('provider'),
                  scan.selfScanned
                    ? translate('self')
                    : scan.labName &&
                      withArchived(scan.labName, scan.labStatus),
                ],
                [
                  translate('scanner'),
                  scan.scannerName &&
                    withArchived(scan.scannerName, scan.scannerStatus),
                ],
                [translate('date'), scan.scanDate && formatDate(scan.scanDate)],
                [translate('cost'), scan.cost && formatPrice(scan.cost)],
                [translate('notes'), scan.notes],
              ]}
            />
          </DetailsCard>
        ))}
        {Receipts && <Receipts roll={roll} />}
        <DetailsCard title={translate('purchase')}>
          <DetailsList
            rows={[
              [
                translate('dateReceived'),
                roll.receivedDate && formatDate(roll.receivedDate),
              ],
              [translate('source'), roll.source],
              [
                translate('price'),
                roll.purchasePrice && (
                  <span className="font-mono">
                    {formatPrice(roll.purchasePrice)}
                  </span>
                ),
              ],
              [
                translate('expiry'),
                roll.expiryYear ? (
                  <>
                    {expiryLabel(roll, '')}
                    {expiry === 'expired' && ` · ${translate('expired')}`}
                    {expiry === 'expiresSoon' &&
                      ` · ${translate('expiresSoon')}`}
                  </>
                ) : null,
              ],
              [
                translate('notes'),
                roll.notes && (
                  <LazyRichTextView value={roll.notes} variant="notes" />
                ),
              ],
            ]}
          />
        </DetailsCard>

        {roll.loading && (
          <DetailsCard title={translate('loadingCard')}>
            <DetailsList
              rows={[
                [
                  translate('camera'),
                  <Link
                    key="camera"
                    className="underline"
                    href={`/gear/cameras/${roll.loading.cameraId}`}
                  >
                    {roll.loading.cameraTitle}
                    {camera?.ownership === 'previouslyOwned' &&
                      ` (${translate('previouslyOwned')})`}
                  </Link>,
                ],
                [translate('cameraMount'), roll.loading.cameraMountName],
                [
                  translate('lens'),
                  roll.loading.lenses.length > 0 && (
                    <ul key="lenses">
                      {roll.loading.lenses.map((lens) => (
                        <li key={lens.id}>
                          <Link
                            className="underline"
                            href={`/gear/lenses/${lens.id}`}
                          >
                            {lens.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ),
                ],
                [
                  translate('lensMount'),
                  [
                    ...new Set(
                      roll.loading.lenses.flatMap(
                        (lens) => lens.mountName ?? []
                      )
                    ),
                  ].join(', '),
                ],
                [
                  translate('cameraFormat'),
                  formatLabels[roll.loading.cameraFormat as FilmFormat] ??
                    roll.loading.cameraFormat,
                ],
                [
                  translate('loadedDate'),
                  roll.loading.loadedDate &&
                    formatDate(roll.loading.loadedDate),
                ],
                [
                  translate('unloadedDate'),
                  roll.loading.unloadedDate &&
                    formatDate(roll.loading.unloadedDate),
                ],
                [
                  translate('exposedFrames'),
                  roll.loading.exposedFrames == null
                    ? null
                    : roll.exposureCapacity == null
                      ? roll.loading.exposedFrames
                      : translate('framesOf', {
                          frames: roll.loading.exposedFrames,
                          capacity: roll.exposureCapacity,
                        }),
                ],
                [
                  translate('shootingNotes'),
                  roll.loading.shootingNotes && (
                    <LazyRichTextView
                      value={roll.loading.shootingNotes}
                      variant="notes"
                    />
                  ),
                ],
              ]}
            />
            {roll.status === 'loaded' &&
              camera?.lensType === 'interchangeable' && (
                <FilmRollLenses roll={roll} camera={camera} />
              )}
          </DetailsCard>
        )}
      </div>
    </div>
  );
}
