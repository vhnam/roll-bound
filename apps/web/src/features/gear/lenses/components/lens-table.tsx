import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { TableCell, TableRow } from '@roll-bound/ui/components/table';

import {
  FavoriteButton,
  formatFocalLength,
  formatMaxAperture,
  GearRowMenu,
  GearTable,
  gearTitle,
  OwnershipBadge,
  RowNote,
} from '#/features/gear/common';
import {
  lensDetailsPath,
  lensNameId,
} from '#/features/gear/lenses/constants/lenses.constants';
import type { LensList } from '#/features/gear/lenses/hooks/use-lens-list';
import { mountLabel } from '#/features/gear/lenses/lib/lens-inventory';
import type { Lens } from '#/features/gear/lenses/queries';

type LensTableProps = {
  list: LensList;
};

export function LensTable({ list }: LensTableProps) {
  return (
    <GearTable
      list={list}
      renderRow={(lens) => <LensRow lens={lens} list={list} />}
    />
  );
}

function LensRow({ lens, list }: { lens: Lens; list: LensList }) {
  const translate = useTranslations('lenses.table');
  const translateGear = useTranslations('gear');
  const title = gearTitle(lens);
  const pending = list.pending.get(lens.id);
  const note = list.rowNote(lens);
  const shortId = list.shortIdById.get(lens.id);

  return (
    <TableRow
      className="cursor-pointer even:bg-muted/50 focus-within:bg-primary/5 hover:bg-primary/5"
      onClick={(event) => {
        // The star, the link and the menu (portaled, but its events bubble here) act on their own.
        if ((event.target as Element).closest('button, a, [role="menu"]'))
          return;
        list.openItem(lens.id);
      }}
    >
      <TableCell className="w-12">
        <FavoriteButton
          item={lens}
          pending={pending}
          isBlocked={note?.isBlocked}
          onToggle={() => list.toggleFavorite(lens)}
        />
      </TableCell>
      <TableCell className="whitespace-normal">
        <Link
          id={lensNameId(lens.id)}
          href={lensDetailsPath(lens.id)}
          onClick={() => list.remember(lens.id)}
          className="flex min-h-11 flex-col justify-center py-1 font-medium hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {title}
          {lens.nickname && (
            <span className="font-normal text-muted-foreground">
              {lens.brand} {lens.model}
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
      <TableCell>{formatFocalLength(lens)}</TableCell>
      <TableCell>{formatMaxAperture(lens)}</TableCell>
      <TableCell>{mountLabel(lens, translate('unknownMount'))}</TableCell>
      <TableCell>
        {lens.serialNumber ? (
          translate('serial', { serial: lens.serialNumber })
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </TableCell>
      {/* One width for every badge, so "Moving…" shifts no column. */}
      {list.ownership.showColumn && (
        <TableCell className="w-36 min-w-36">
          <OwnershipBadge
            ownership={lens.ownership}
            isMoving={pending === 'ownership'}
          />
        </TableCell>
      )}
      <TableCell className="w-12 text-right">
        <GearRowMenu item={lens} list={list} />
      </TableCell>
    </TableRow>
  );
}
