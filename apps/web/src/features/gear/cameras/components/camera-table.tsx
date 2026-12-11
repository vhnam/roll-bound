import Link from 'next/link';

import { TableCell, TableRow } from '@roll-bound/ui/components/table';

import {
  cameraDetailsPath,
  cameraNameId,
  FILM_FORMAT_LABELS,
} from '#/features/gear/cameras/constants/cameras.constants';
import type { CameraList } from '#/features/gear/cameras/hooks/use-camera-list';
import { lensLabel } from '#/features/gear/cameras/lib/camera-inventory';
import type { Camera } from '#/features/gear/cameras/queries';
import {
  OWNERSHIP_LABELS,
  FavoriteButton,
  GearRowMenu,
  GearTable,
  gearTitle,
} from '#/features/gear/common';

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
  const lensSerial = camera.builtInLens?.serialNumber ?? null;
  if (!camera.builtInLens) {
    return (
      camera.serialNumber ?? <span className="text-muted-foreground">—</span>
    );
  }
  if (!camera.serialNumber && !lensSerial) {
    return <span className="text-muted-foreground">—</span>;
  }
  return (
    <span className="flex flex-col">
      {camera.serialNumber && <span>Camera {camera.serialNumber}</span>}
      {lensSerial && <span>Lens {lensSerial}</span>}
    </span>
  );
}

function CameraRow({ camera, list }: { camera: Camera; list: CameraList }) {
  const title = gearTitle(camera);
  const pending = list.pending.get(camera.id);
  const shortId = list.shortIdById.get(camera.id);

  return (
    <TableRow
      className="cursor-pointer focus-within:bg-muted/50 hover:bg-muted/50"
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
          onToggle={() => list.toggleFavorite(camera)}
        />
      </TableCell>
      <TableCell className="whitespace-normal">
        <Link
          id={cameraNameId(camera.id)}
          href={cameraDetailsPath(camera.id)}
          className="flex min-h-11 flex-col justify-center py-1 font-medium hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {title}
          {camera.nickname && (
            <span className="font-normal text-muted-foreground">
              {camera.brand} {camera.model}
            </span>
          )}
          {shortId && (
            <span className="font-normal text-muted-foreground">
              ID {shortId}
            </span>
          )}
        </Link>
        {pending === 'ownership' && (
          <span className="text-muted-foreground">Moving…</span>
        )}
      </TableCell>
      <TableCell className="font-mono">
        {FILM_FORMAT_LABELS[camera.format]}
      </TableCell>
      <TableCell className="whitespace-normal">{lensLabel(camera)}</TableCell>
      <TableCell className="font-mono">
        <SerialNumbers camera={camera} />
      </TableCell>
      {list.ownership.showColumn && (
        <TableCell>{OWNERSHIP_LABELS[camera.ownership]}</TableCell>
      )}
      <TableCell className="w-12 text-right">
        <GearRowMenu item={camera} list={list} />
      </TableCell>
    </TableRow>
  );
}
