import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, isNull } from 'drizzle-orm';

import {
  ERROR_CODES,
  type Camera,
  type CreateCamera,
  type UpdateCamera,
} from '@roll-bound/contracts';

import type { Database, Transaction } from '#/core/database/database.constants';
import { ApiError } from '#/core/http/api-error';
import { filmRollSessions } from '#/modules/film-rolls/film-rolls.table';
import {
  assertVersion,
  gearHasHistory,
  gearNotFound,
  reserveGearId,
} from '#/modules/gear/common/gear-write';
import { MountsService } from '#/modules/gear/mounts/mounts.service';

import {
  CameraRow,
  CamerasRepository,
  CameraValues,
} from './cameras.repository';

type CameraInput =
  | Omit<CreateCamera, 'id'>
  | Omit<UpdateCamera, 'expectedVersion'>;

// The built-in lens arrives nested and is stored as columns on the camera. Saving an
// interchangeable camera clears every built-in column, as the lens type change needs.
function toValues({
  purchasePrice,
  builtInLens,
  ...fields
}: CameraInput): CameraValues {
  return {
    ...fields,
    purchasePriceAmount: purchasePrice?.amount ?? null,
    purchasePriceCurrency: purchasePrice?.currency ?? null,
    builtInLensName: builtInLens?.name ?? null,
    builtInFocalMinMm: builtInLens?.focalMinMm ?? null,
    builtInFocalMaxMm: builtInLens?.focalMaxMm ?? null,
    builtInMaxApertureWide: builtInLens?.maxApertureWide ?? null,
    builtInMaxApertureTele: builtInLens?.maxApertureTele ?? null,
    builtInApertures: builtInLens?.apertures ?? null,
    builtInSerialNumber: builtInLens?.serialNumber ?? null,
  };
}

// The wire shape (the contract's Camera). Never send rows: the owner and the roll flag stay inside.
function toResponse(
  {
    purchasePriceAmount,
    purchasePriceCurrency,
    everUsedOnRoll,
    builtInLensName,
    builtInFocalMinMm,
    builtInFocalMaxMm,
    builtInMaxApertureWide,
    builtInMaxApertureTele,
    builtInApertures,
    builtInSerialNumber,
    lensType,
    mountId,
    ...camera
  }: CameraRow,
  loaded = false
): Camera {
  const common = {
    ...camera,
    purchasePrice:
      purchasePriceAmount === null || purchasePriceCurrency === null
        ? null
        : { amount: purchasePriceAmount, currency: purchasePriceCurrency },
    canDelete: !everUsedOnRoll && !loaded,
    loaded,
    deleteBlockedBy: loaded
      ? ('filmLoaded' as const)
      : everUsedOnRoll
        ? ('rollHistory' as const)
        : null,
  };
  if (lensType === 'interchangeable') {
    return { ...common, lensType, mountId, builtInLens: null };
  }
  // The table's check makes every required built-in column set on a fixed camera,
  // and saving one clears its mount.
  return {
    ...common,
    lensType,
    mountId: null,
    builtInLens: {
      name: builtInLensName!,
      focalMinMm: builtInFocalMinMm!,
      focalMaxMm: builtInFocalMaxMm!,
      maxApertureWide: builtInMaxApertureWide!,
      maxApertureTele: builtInMaxApertureTele,
      apertures: builtInApertures!,
      serialNumber: builtInSerialNumber,
    },
  };
}

export type CameraResponse = Camera;

@Injectable()
export class CamerasService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly cameras: CamerasRepository,
    private readonly mounts: MountsService
  ) {}

  private async assertNotLoaded(tx: Transaction, ownerId: string, id: string) {
    const [session] = await tx
      .select({ id: filmRollSessions.id })
      .from(filmRollSessions)
      .where(
        and(
          eq(filmRollSessions.ownerId, ownerId),
          eq(filmRollSessions.cameraId, id),
          eq(filmRollSessions.open, true),
          isNull(filmRollSessions.deletedAt)
        )
      );
    if (session)
      throw new ApiError(
        HttpStatus.CONFLICT,
        ERROR_CODES.CAMERA_LOADED,
        'This camera has film loaded.'
      );
  }

  async list(ownerId: string) {
    const cameras = await this.cameras.findAll(ownerId);
    const sessions = await this.db
      .select({ cameraId: filmRollSessions.cameraId })
      .from(filmRollSessions)
      .where(
        and(
          eq(filmRollSessions.ownerId, ownerId),
          eq(filmRollSessions.open, true),
          isNull(filmRollSessions.deletedAt)
        )
      );
    const loaded = new Set(sessions.map((session) => session.cameraId));
    return cameras.map((camera) => toResponse(camera, loaded.has(camera.id)));
  }

  async findOne(ownerId: string, id: string) {
    const camera = await this.cameras.findOne(ownerId, id);
    if (!camera) {
      throw gearNotFound();
    }
    const sessions = await this.db
      .select({ id: filmRollSessions.id })
      .from(filmRollSessions)
      .where(
        and(
          eq(filmRollSessions.ownerId, ownerId),
          eq(filmRollSessions.cameraId, id),
          eq(filmRollSessions.open, true),
          isNull(filmRollSessions.deletedAt)
        )
      );
    return toResponse(camera, sessions.length > 0);
  }

  async create(ownerId: string, { id, ...input }: CreateCamera) {
    const camera = await this.db.transaction(async (tx) => {
      await reserveGearId(tx, ownerId, 'cameras', id, () =>
        this.cameras.exists(tx, ownerId, id)
      );
      await this.mounts.assertSelectable(tx, input.mountId);
      await this.cameras.insert(tx, ownerId, id, toValues(input));
      return this.cameras.findOne(ownerId, id, tx);
    });
    return toResponse(camera!);
  }

  async update(
    ownerId: string,
    id: string,
    { expectedVersion, ...input }: UpdateCamera
  ) {
    const camera = await this.db.transaction(async (tx) => {
      const current = await this.cameras.lock(tx, ownerId, id);
      assertVersion(current, expectedVersion);
      if (input.ownership === 'previouslyOwned')
        await this.assertNotLoaded(tx, ownerId, id);
      await this.mounts.assertSelectable(tx, input.mountId);
      await this.cameras.update(tx, ownerId, id, toValues(input));
      return this.cameras.findOne(ownerId, id, tx);
    });
    return this.findOne(ownerId, camera!.id);
  }

  // Roll history wins over a stale version: the photographer can't delete it either way.
  async delete(ownerId: string, id: string, expectedVersion: number) {
    await this.db.transaction(async (tx) => {
      const current = await this.cameras.lock(tx, ownerId, id);
      if (current) await this.assertNotLoaded(tx, ownerId, id);
      if (current?.everUsedOnRoll) {
        throw gearHasHistory();
      }
      assertVersion(current, expectedVersion);
      await this.cameras.delete(tx, ownerId, id);
    });
    return { id };
  }
}
