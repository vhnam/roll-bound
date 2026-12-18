'use client';

import { IconCamera, IconDots, IconPencil } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { ReactNode } from 'react';

import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Badge } from '@roll-bound/ui/components/badge';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@roll-bound/ui/components/dropdown-menu';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@roll-bound/ui/components/empty';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import {
  CAMERAS_PATH,
  cameraEditPath,
} from '#/features/gear/cameras/constants/cameras.constants';
import { useCameraDetails } from '#/features/gear/cameras/hooks/use-camera-details';
import { useCameraLabels } from '#/features/gear/cameras/hooks/use-camera-labels';
import { formatSpeed } from '#/features/gear/cameras/lib/shutter-speeds';
import type { Camera } from '#/features/gear/cameras/queries';
import {
  DeleteGearDialog,
  DetailsChips,
  FavoriteButton,
  formatFocalLength,
  formatMaxAperture,
  gearTitle,
  useGearLabels,
} from '#/features/gear/common';

import {
  DetailsCard,
  DetailsList,
  useFormatPrice,
  useFormatDate,
} from '#/shared/components/details-card';
import { LazyRichTextView } from '#/shared/components/lazy-rich-text-view';
import { useDocumentTitle } from '#/shared/hooks/use-document-title';
import { useFilmFormatLabels } from '#/shared/hooks/use-film-format-labels';

/** The Camera details screen. */
export function CameraDetails({ id }: { id: string }) {
  const translate = useTranslations('cameras.details');
  const translateCommon = useTranslations('common');
  const labels = useGearLabels();
  const cameraLabels = useCameraLabels();
  const formats = useFilmFormatLabels();
  const formatDate = useFormatDate();
  const formatPrice = useFormatPrice();
  const details = useCameraDetails(id);
  const { camera } = details;
  useDocumentTitle(camera ? gearTitle(camera) : null);

  if (details.status === 'loading') {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={translate('loading')}
        className="flex flex-col gap-4 p-8"
      >
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (details.status === 'notFound') {
    return (
      <div className="p-8">
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <IconCamera aria-hidden />
            </EmptyMedia>
            <EmptyTitle>{translate('notFoundTitle')}</EmptyTitle>
            <EmptyDescription>
              {translate('notFoundDescription')}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link
              href={CAMERAS_PATH}
              className={buttonVariants({ variant: 'outline' })}
            >
              {translate('back')}
            </Link>
          </EmptyContent>
        </Empty>
      </div>
    );
  }

  if (details.status === 'error' || !camera) {
    return (
      <div className="p-8">
        <Alert variant="destructive">
          <AlertDescription>{translate('loadFailed')}</AlertDescription>
          <AlertAction>
            <Button
              variant="outline"
              size="sm"
              disabled={details.isRetrying}
              onClick={details.retry}
            >
              {details.isRetrying
                ? translateCommon('retrying')
                : translateCommon('retry')}
            </Button>
          </AlertAction>
        </Alert>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-4 border-b px-8 py-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-2">
            <h1 className="truncate font-heading text-2xl">
              {gearTitle(camera)}
            </h1>
            {camera.ownership === 'previouslyOwned' && (
              <Badge variant="secondary">
                {labels.ownership.previouslyOwned}
              </Badge>
            )}
          </div>
          {camera.nickname && (
            <p className="text-muted-foreground">
              {camera.brand} {camera.model}
            </p>
          )}
        </div>
        <CameraActions camera={camera} details={details} />
      </div>

      <div className="flex flex-col gap-6 p-8">
        <DetailsCard title={translate('specifications')}>
          <DetailsList
            rows={[
              [translate('brand'), camera.brand],
              [translate('model'), camera.model],
              [translate('nickname'), camera.nickname],
              [translate('format'), formats[camera.format]],
              [
                camera.builtInLens
                  ? translate('cameraSerial')
                  : translate('serial'),
                camera.serialNumber && (
                  <span className="font-mono">{camera.serialNumber}</span>
                ),
              ],
              [translate('lensType'), cameraLabels.lensType[camera.lensType]],
              ...(camera.builtInLens
                ? ([
                    [translate('builtInLens'), camera.builtInLens.name],
                    [
                      translate('focalLength'),
                      formatFocalLength(camera.builtInLens),
                    ],
                    [
                      translate('maxAperture'),
                      formatMaxAperture(camera.builtInLens),
                    ],
                  ] as [string, ReactNode][])
                : ([[translate('mount'), cameraLabels.lens(camera)]] as [
                    string,
                    ReactNode,
                  ][])),
            ]}
          />
        </DetailsCard>

        {camera.builtInLens && (
          <DetailsCard title={translate('markings')}>
            <DetailsChips
              label={translate('markings')}
              values={camera.builtInLens.apertures.map((value) => `f/${value}`)}
            />
          </DetailsCard>
        )}

        <DetailsCard title={translate('speeds')}>
          <DetailsChips
            label={translate('speeds')}
            values={[
              ...camera.shutterSpeeds.map(formatSpeed),
              ...(camera.hasBulb ? ['B'] : []),
              ...(camera.hasTime ? ['T'] : []),
            ]}
          />
        </DetailsCard>

        <DetailsCard title={translate('ownership')}>
          <DetailsList
            rows={[
              [translate('ownershipRow'), labels.ownership[camera.ownership]],
              ...(camera.builtInLens
                ? ([
                    [
                      translate('lensSerial'),
                      camera.builtInLens.serialNumber && (
                        <span className="font-mono">
                          {camera.builtInLens.serialNumber}
                        </span>
                      ),
                    ],
                  ] as [string, ReactNode][])
                : []),
              [
                translate('condition'),
                camera.condition && labels.condition[camera.condition],
              ],
              [
                translate('purchaseDate'),
                camera.purchaseDate && formatDate(camera.purchaseDate),
              ],
              [
                translate('purchasePrice'),
                camera.purchasePrice && (
                  <span className="font-mono">
                    {formatPrice(camera.purchasePrice)}
                  </span>
                ),
              ],
              [
                translate('notes'),
                camera.notes && (
                  <LazyRichTextView value={camera.notes} variant="notes" />
                ),
              ],
            ]}
          />
        </DetailsCard>
      </div>

      <DeleteGearDialog
        deletion={details.deletion}
        noun="camera"
        onMarkNoLongerOwned={details.changeOwnership}
      />
    </div>
  );
}

type CameraActionsProps = {
  camera: Camera;
  details: ReturnType<typeof useCameraDetails>;
};

function CameraActions({ camera, details }: CameraActionsProps) {
  const translate = useTranslations('cameras.details');
  const translateRow = useTranslations('gear.rowMenu');
  const { pending } = details;
  return (
    <div className="flex shrink-0 items-center gap-2">
      <FavoriteButton
        item={camera}
        pending={pending}
        onToggle={() => details.toggleFavorite(camera)}
      />
      <Link
        href={cameraEditPath(camera.id)}
        className={buttonVariants({ variant: 'outline' })}
      >
        <IconPencil aria-hidden data-icon="inline-start" />
        {translateRow('edit')}
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="icon"
              aria-label={translate('moreActions', {
                title: gearTitle(camera),
              })}
            />
          }
        >
          <IconDots />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            disabled={pending !== undefined}
            onClick={() => details.changeOwnership(camera)}
          >
            {camera.ownership === 'owned'
              ? translateRow('markNoLongerOwned')
              : translateRow('restore')}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            disabled={pending !== undefined}
            onClick={() => details.deletion.open(camera)}
          >
            {translateRow('delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
