import { HttpStatus } from '@nestjs/common';

import {
  ERROR_CODES,
  FIELD_REASONS,
  type GearCollection,
} from '@roll-bound/contracts';

import type { Transaction } from '#/core/database/database.constants';
import { ApiError, invalidInput } from '#/core/http/api-error';

import { gearIdReservations } from './gear-id-reservations.table';

export type { GearCollection };

export const GEAR_UNAVAILABLE = ERROR_CODES.GEAR_UNAVAILABLE;

// Missing and foreign IDs answer the same, so nothing reveals another owner's gear.
export const gearNotFound = () =>
  new ApiError(
    HttpStatus.NOT_FOUND,
    ERROR_CODES.NOT_FOUND,
    'This item was not found.'
  );

export const staleVersion = () =>
  new ApiError(
    HttpStatus.CONFLICT,
    ERROR_CODES.STALE_VERSION,
    'This item was changed since you opened it.'
  );

export const gearHasHistory = () =>
  new ApiError(
    HttpStatus.CONFLICT,
    ERROR_CODES.GEAR_HAS_HISTORY,
    "This item has been used on a roll, so it can't be deleted."
  );

export const unknownMount = () =>
  invalidInput({ mountId: FIELD_REASONS.mountRemoved });

// Claims a client-generated ID inside the create's transaction. The reservation
// outlives the item, so a retried create after a deletion can't restore it: the
// unique key decides, not an earlier read. A concurrent create of the same ID
// waits here for the first transaction, then sees the conflict.
export async function reserveGearId(
  tx: Transaction,
  ownerId: string,
  collection: GearCollection,
  itemId: string,
  itemExists: () => Promise<boolean>
) {
  const reserved = await tx
    .insert(gearIdReservations)
    .values({ ownerId, collection, itemId })
    .onConflictDoNothing()
    .returning({ itemId: gearIdReservations.itemId });
  if (reserved.length > 0) {
    return;
  }
  if (await itemExists()) {
    throw new ApiError(
      HttpStatus.CONFLICT,
      ERROR_CODES.ID_IN_USE,
      'An item with this ID already exists.'
    );
  }
  throw new ApiError(
    HttpStatus.CONFLICT,
    ERROR_CODES.ITEM_DELETED,
    'This item was saved and then deleted.'
  );
}

// The checks an update or a deletion makes on the row it locked.
export function assertVersion<Row extends { version: number }>(
  current: Row | undefined,
  expectedVersion: number
): asserts current is Row {
  if (!current) {
    throw gearNotFound();
  }
  if (current.version !== expectedVersion) {
    throw staleVersion();
  }
}

export const mountNameInUse = () =>
  new ApiError(
    HttpStatus.CONFLICT,
    ERROR_CODES.MOUNT_NAME_IN_USE,
    'A mount with this name already exists.',
    { name: 'A mount with this name already exists.' }
  );

export const mountInUse = (gearCount: number) =>
  new ApiError(
    HttpStatus.CONFLICT,
    ERROR_CODES.MOUNT_IN_USE,
    `Used by ${gearCount} ${gearCount === 1 ? 'camera or lens' : 'cameras and lenses'}, so it cannot be deleted.`
  );
