import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { Badge } from '@roll-bound/ui/components/badge';
import { TableCell, TableRow } from '@roll-bound/ui/components/table';

import {
  cameraDetailsPath,
  cameraNameId,
} from '#/features/gear/cameras/constants/cameras.constants';
import { useCameraLabels } from '#/features/gear/cameras/hooks/use-camera-labels';
import type { CameraList } from '#/features/gear/cameras/hooks/use-camera-list';
import type { Camera } from '#/features/gear/cameras/queries';
import {
  FavoriteButton,
  GearRowMenu,
  GearTable,
  gearTitle,
  OwnershipBadge,
  RowNote,
} from '#/features/gear/common';

import { useFilmFormatLabels } from '#/shared/hooks/use-film-format-labels';

type CameraTableProps = {
  list: CameraList;
};

export function CameraTable({ list }: CameraTableProps) {
  return (
    <GearTable
      list={list}
      renderRow={(camera) => <CameraRow camera={camera} list={list} />}
    />
  );
}

/** A fixed-lens camera labels both numbers (AC18); a dash when there is none. */
function SerialNumbers({ camera }: { camera: Camera }) {
  const translate = useTranslations('cameras.table');
  const lensSerial = camera.builtInLens?.serialNumber ?? null;
  if (!camera.builtInLens) {
    return camera.serialNumber ? (
      translate('serial', { serial: camera.serialNumber })
    ) : (
      <span className="text-muted-foreground">—</span>
    );
  }
  if (!camera.serialNumber && !lensSerial) {
    return <span className="text-muted-foreground">—</span>;
  }
  return (
    <span className="flex flex-col">
      {camera.serialNumber && (
        <span>
          {translate('cameraSerial', { serial: camera.serialNumber })}
        </span>
      )}
      {lensSerial && (
        <span>{translate('lensSerial', { serial: lensSerial })}</span>
      )}
    </span>
  );
}

function CameraRow({ camera, list }: { camera: Camera; list: CameraList }) {
  const translate = useTranslations('cameras.table');
  const translateGear = useTranslations('gear');
  const labels = useCameraLabels();
  const formats = useFilmFormatLabels();
  const title = gearTitle(camera);
  const pending = list.pending.get(camera.id);
  const note = list.rowNote(camera);
  const shortId = list.shortIdById.get(camera.id);

  return (
    <TableRow
      className="cursor-pointer even:bg-muted/50 focus-within:bg-primary/5 hover:bg-primary/5"
      onClick={(event) => {
        // The star, the link and the menu (portaled, but its events bubble here) act on their own.
        if ((event.target as Element).closest('button, a, [role="menu"]'))
          return;
        list.openItem(camera.id);
      }}
    >
      <TableCell className="w-12">
        <FavoriteButton
          item={camera}
          pending={pending}
          isBlocked={note?.isBlocked}
          onToggle={() => list.toggleFavorite(camera)}
        />
      </TableCell>
      <TableCell className="whitespace-normal">
        <Link
          id={cameraNameId(camera.id)}
          href={cameraDetailsPath(camera.id)}
          onClick={() => list.remember(camera.id)}
          className="flex min-h-11 flex-col justify-center py-1 font-medium hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {title}
          {camera.loaded && (
            <Badge variant="secondary">{translate('loaded')}</Badge>
          )}
          {camera.nickname && (
            <span className="font-normal text-muted-foreground">
              {camera.brand} {camera.model}
            </span>
          )}
          {shortId && (
            <span className="font-normal text-muted-foreground">
              {translate('shortId', { id: shortId })}
            </span>
          )}
        </Link>
        <RowNote note={note} />
        {/* The Ownership column shows it in its badge. */}
        {pending === 'ownership' && !list.ownership.showColumn && (
          <span className="text-muted-foreground">
            {translateGear('moving')}
          </span>
        )}
      </TableCell>
      <TableCell className="font-mono">{formats[camera.format]}</TableCell>
      <TableCell className="whitespace-normal">{labels.lens(camera)}</TableCell>
      <TableCell className="font-mono">
        <SerialNumbers camera={camera} />
      </TableCell>
      {/* One width for every badge, so "Moving…" shifts no column. */}
      {list.ownership.showColumn && (
        <TableCell className="w-36 min-w-36">
          <OwnershipBadge
            ownership={camera.ownership}
            isMoving={pending === 'ownership'}
          />
        </TableCell>
      )}
      <TableCell className="w-12 text-right">
        <GearRowMenu item={camera} list={list} />
      </TableCell>
    </TableRow>
  );
}
