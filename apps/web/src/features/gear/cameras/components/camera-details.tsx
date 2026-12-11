'use client';

import { IconCamera, IconDots, IconPencil } from '@tabler/icons-react';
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
import { RichTextView } from '@roll-bound/ui/composed/rich-text-editor';

import {
  CAMERAS_PATH,
  cameraEditPath,
  FILM_FORMAT_LABELS,
  LENS_TYPE_LABELS,
} from '#/features/gear/cameras/constants/cameras.constants';
import { useCameraDetails } from '#/features/gear/cameras/hooks/use-camera-details';
import { lensLabel } from '#/features/gear/cameras/lib/camera-inventory';
import { formatSpeed } from '#/features/gear/cameras/lib/shutter-speeds';
import type { Camera } from '#/features/gear/cameras/queries';
import {
  CONDITION_LABELS,
  DeleteGearDialog,
  DetailsCard,
  DetailsList,
  FavoriteButton,
  formatDate,
  formatFocalLength,
  formatMaxAperture,
  gearTitle,
  OWNERSHIP_LABELS,
} from '#/features/gear/common';

/** Recorded values as chips, or "Not recorded". */
function Chips({ label, values }: { label: string; values: string[] }) {
  if (values.length === 0) {
    return <p className="text-muted-foreground">Not recorded</p>;
  }
  return (
    <ul aria-label={label} className="flex flex-wrap gap-2">
      {values.map((value) => (
        <li
          key={value}
          className="flex h-8 items-center border border-primary/50 bg-primary/10 px-2.5 font-mono"
        >
          {value}
        </li>
      ))}
    </ul>
  );
}

/** The Camera details screen. */
export function CameraDetails({ id }: { id: string }) {
  const details = useCameraDetails(id);
  const { camera } = details;

  if (details.status === 'loading') {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading the camera"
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
            <EmptyTitle>Camera not found</EmptyTitle>
            <EmptyDescription>
              It may have been deleted, or the link is wrong.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link
              href={CAMERAS_PATH}
              className={buttonVariants({ variant: 'outline' })}
            >
              Back to cameras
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
          <AlertDescription>Couldn't load this camera.</AlertDescription>
          <AlertAction>
            <Button
              variant="outline"
              size="sm"
              disabled={details.isRetrying}
              onClick={details.retry}
            >
              {details.isRetrying ? 'Retrying…' : 'Retry'}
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
              <Badge variant="secondary">Previously owned</Badge>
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
        <DetailsCard title="Body specifications">
          <DetailsList
            rows={[
              ['Brand', camera.brand],
              ['Model', camera.model],
              ['Your name for this camera', camera.nickname],
              ['Film format', FILM_FORMAT_LABELS[camera.format]],
              [
                camera.builtInLens ? 'Camera serial number' : 'Serial number',
                camera.serialNumber && (
                  <span className="font-mono">{camera.serialNumber}</span>
                ),
              ],
              ['Lens type', LENS_TYPE_LABELS[camera.lensType]],
              ...(camera.builtInLens
                ? ([
                    ['Built-in lens', camera.builtInLens.name],
                    ['Focal length', formatFocalLength(camera.builtInLens)],
                    ['Maximum aperture', formatMaxAperture(camera.builtInLens)],
                  ] as [string, ReactNode][])
                : ([['Mount', lensLabel(camera)]] as [string, ReactNode][])),
            ]}
          />
        </DetailsCard>

        {camera.builtInLens && (
          <DetailsCard title="Aperture markings">
            <Chips
              label="Aperture markings"
              values={camera.builtInLens.apertures.map((value) => `f/${value}`)}
            />
          </DetailsCard>
        )}

        <DetailsCard title="Shutter speeds">
          <Chips
            label="Shutter speeds"
            values={[
              ...camera.shutterSpeeds.map(formatSpeed),
              ...(camera.hasBulb ? ['B'] : []),
              ...(camera.hasTime ? ['T'] : []),
            ]}
          />
        </DetailsCard>

        <DetailsCard title="Ownership, purchase and notes">
          <DetailsList
            rows={[
              ['Ownership', OWNERSHIP_LABELS[camera.ownership]],
              ...(camera.builtInLens
                ? ([
                    [
                      'Lens serial number',
                      camera.builtInLens.serialNumber && (
                        <span className="font-mono">
                          {camera.builtInLens.serialNumber}
                        </span>
                      ),
                    ],
                  ] as [string, ReactNode][])
                : []),
              [
                'Condition',
                camera.condition && CONDITION_LABELS[camera.condition],
              ],
              [
                'Purchase date',
                camera.purchaseDate && formatDate(camera.purchaseDate),
              ],
              [
                'Purchase price',
                camera.purchasePrice && (
                  <span className="font-mono">
                    {camera.purchasePrice.amount}{' '}
                    {camera.purchasePrice.currency}
                  </span>
                ),
              ],
              ['Notes', camera.notes && <RichTextView value={camera.notes} />],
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
        Edit
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="icon"
              aria-label={`More actions for ${gearTitle(camera)}`}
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
              ? 'Mark as no longer owned'
              : 'Restore'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            disabled={pending !== undefined}
            onClick={() => details.deletion.open(camera)}
          >
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
