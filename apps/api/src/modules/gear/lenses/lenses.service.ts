import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';

import type { CreateLens, Lens, UpdateLens } from '@roll-bound/contracts';

import type { Database } from '#/core/database/database.constants';
import {
  assertVersion,
  gearHasHistory,
  gearNotFound,
  reserveGearId,
} from '#/modules/gear/common/gear-write';
import { MountsService } from '#/modules/gear/mounts/mounts.service';

import { LensesRepository, LensRow, LensValues } from './lenses.repository';

function toValues({
  purchasePrice,
  ...fields
}: Omit<CreateLens, 'id'> | Omit<UpdateLens, 'expectedVersion'>): LensValues {
  return {
    ...fields,
    purchasePriceAmount: purchasePrice?.amount ?? null,
    purchasePriceCurrency: purchasePrice?.currency ?? null,
  };
}

// The wire shape (the contract's Lens). Never send rows: the owner and the roll flag stay inside.
function toResponse({
  purchasePriceAmount,
  purchasePriceCurrency,
  everUsedOnRoll,
  ...lens
}: LensRow): Lens {
  return {
    ...lens,
    purchasePrice:
      purchasePriceAmount === null || purchasePriceCurrency === null
        ? null
        : { amount: purchasePriceAmount, currency: purchasePriceCurrency },
    canDelete: !everUsedOnRoll,
  };
}

export type LensResponse = Lens;

@Injectable()
export class LensesService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly lenses: LensesRepository,
    private readonly mounts: MountsService
  ) {}

  async list(ownerId: string) {
    return (await this.lenses.findAll(ownerId)).map(toResponse);
  }

  async findOne(ownerId: string, id: string) {
    const lens = await this.lenses.findOne(ownerId, id);
    if (!lens) {
      throw gearNotFound();
    }
    return toResponse(lens);
  }

  async create(ownerId: string, { id, ...input }: CreateLens) {
    const lens = await this.db.transaction(async (tx) => {
      await reserveGearId(tx, ownerId, 'lenses', id, () =>
        this.lenses.exists(tx, ownerId, id)
      );
      await this.mounts.assertSelectable(tx, input.mountId, null);
      await this.lenses.insert(tx, ownerId, id, toValues(input));
      return this.lenses.findOne(ownerId, id, tx);
    });
    return toResponse(lens!);
  }

  async update(
    ownerId: string,
    id: string,
    { expectedVersion, ...input }: UpdateLens
  ) {
    const lens = await this.db.transaction(async (tx) => {
      const current = await this.lenses.lock(tx, ownerId, id);
      assertVersion(current, expectedVersion);
      await this.mounts.assertSelectable(tx, input.mountId, current);
      await this.lenses.update(tx, ownerId, id, toValues(input));
      return this.lenses.findOne(ownerId, id, tx);
    });
    return toResponse(lens!);
  }

  // Roll history wins over a stale version: the photographer can't delete it either way.
  async delete(ownerId: string, id: string, expectedVersion: number) {
    await this.db.transaction(async (tx) => {
      const current = await this.lenses.lock(tx, ownerId, id);
      if (current?.everUsedOnRoll) {
        throw gearHasHistory();
      }
      assertVersion(current, expectedVersion);
      await this.lenses.delete(tx, ownerId, id);
    });
    return { id };
  }
}
