import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { DrizzleQueryError } from 'drizzle-orm';

import {
  type AdminMount,
  type CreateMount,
  ERROR_CODES,
  type Mount,
  type UpdateMount,
} from '@roll-bound/contracts';

import type { Database, Executor } from '#/core/database/database.constants';
import { ApiError } from '#/core/http/api-error';
import {
  assertVersion,
  gearNotFound,
  mountInUse,
  mountNameInUse,
  unknownMount,
} from '#/modules/gear/common/gear-write';

import { MountsRepository } from './mounts.repository';

const UNIQUE_VIOLATION = '23505';

// A repeated name or ID is a unique violation; which one is told by the index.
function asConflict(error: unknown): unknown {
  if (
    error instanceof DrizzleQueryError &&
    (error.cause as { code?: string } | undefined)?.code === UNIQUE_VIOLATION
  ) {
    const { constraint } = error.cause as { constraint?: string };
    if (constraint === 'mounts_name_index') {
      return mountNameInUse();
    }
    if (constraint === 'mounts_pkey') {
      return new ApiError(
        HttpStatus.CONFLICT,
        ERROR_CODES.ID_IN_USE,
        'A mount with this ID already exists.'
      );
    }
  }
  return error;
}

@Injectable()
export class MountsService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly mounts: MountsRepository
  ) {}

  // Every photographer chooses from this list. Unknown mount is added by the form
  // and is not a mount.
  list(): Promise<Mount[]> {
    return this.mounts.findAll();
  }

  listAdmin(): Promise<AdminMount[]> {
    return this.mounts.findAllAdmin();
  }

  async findOneAdmin(id: string): Promise<AdminMount> {
    const mount = await this.mounts.findOneAdmin(id);
    if (!mount) {
      throw gearNotFound();
    }
    return mount;
  }

  async create({ id, ...values }: CreateMount): Promise<AdminMount> {
    try {
      await this.db.transaction((tx) => this.mounts.insert(tx, id, values));
    } catch (error) {
      throw asConflict(error);
    }
    return this.findOneAdmin(id);
  }

  async update(
    id: string,
    { expectedVersion, ...values }: UpdateMount
  ): Promise<AdminMount> {
    try {
      await this.db.transaction(async (tx) => {
        assertVersion(await this.mounts.lock(tx, id), expectedVersion);
        await this.mounts.update(tx, id, values);
      });
    } catch (error) {
      throw asConflict(error);
    }
    return this.findOneAdmin(id);
  }

  // The mount is locked first, and gear writes share-lock it, so a save that is
  // under way finishes before the count is read.
  async delete(id: string, expectedVersion: number) {
    await this.db.transaction(async (tx) => {
      assertVersion(await this.mounts.lock(tx, id), expectedVersion);
      const count = await this.mounts.countGear(tx, id);
      if (count > 0) {
        throw mountInUse(count);
      }
      await this.mounts.softDelete(tx, id);
    });
    return { id };
  }

  // Null is Unknown mount. Any other ID must be a mount that isn't deleted.
  async assertSelectable(executor: Executor, mountId: string | null) {
    if (mountId !== null && !(await this.mounts.exists(executor, mountId))) {
      throw unknownMount();
    }
  }
}
