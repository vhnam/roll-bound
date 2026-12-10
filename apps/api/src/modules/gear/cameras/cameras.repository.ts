import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, getTableColumns, isNull, sql } from 'drizzle-orm';

import type {
  Database,
  Executor,
  Transaction,
} from '@/core/database/database.constants';
import { mountNames } from '@/modules/gear/mounts/mounts.table';

import { cameras } from './cameras.table';

// The owner and the timestamps stay out of the wire shape (the spec's record).
const {
  ownerId: _ownerId,
  createdAt: _createdAt,
  updatedAt: _updatedAt,
  deletedAt: _deletedAt,
  ...cameraColumns
} = getTableColumns(cameras);

export type CameraRow = Awaited<
  ReturnType<CamerasRepository['findAll']>
>[number];
export type CameraValues = Omit<
  typeof cameras.$inferInsert,
  | 'ownerId'
  | 'id'
  | 'version'
  | 'everUsedOnRoll'
  | 'createdAt'
  | 'updatedAt'
  | 'deletedAt'
>;

// Every query is scoped by owner and skips soft-deleted rows: another owner's camera is simply not found.
@Injectable()
export class CamerasRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  private select(executor: Executor) {
    return executor
      .select({ ...cameraColumns, mountName: mountNames.displayName })
      .from(cameras)
      .leftJoin(
        mountNames,
        and(
          eq(mountNames.mountId, cameras.mountId),
          eq(mountNames.isPrimary, true),
          isNull(mountNames.deletedAt)
        )
      );
  }

  findAll(ownerId: string) {
    return this.select(this.db)
      .where(and(eq(cameras.ownerId, ownerId), isNull(cameras.deletedAt)))
      .orderBy(asc(cameras.brand), asc(cameras.model), asc(cameras.id));
  }

  async findOne(ownerId: string, id: string, executor: Executor = this.db) {
    const [camera] = await this.select(executor).where(
      and(
        eq(cameras.ownerId, ownerId),
        eq(cameras.id, id),
        isNull(cameras.deletedAt)
      )
    );
    return camera;
  }

  // Locks the row until the transaction ends, so edits and deletion of one camera
  // run one after another and each sees the other's version.
  async lock(tx: Transaction, ownerId: string, id: string) {
    const [camera] = await tx
      .select({
        version: cameras.version,
        mountId: cameras.mountId,
        format: cameras.format,
        everUsedOnRoll: cameras.everUsedOnRoll,
      })
      .from(cameras)
      .where(
        and(
          eq(cameras.ownerId, ownerId),
          eq(cameras.id, id),
          isNull(cameras.deletedAt)
        )
      )
      .for('update');
    return camera;
  }

  async exists(tx: Transaction, ownerId: string, id: string) {
    return (await this.lock(tx, ownerId, id)) !== undefined;
  }

  async insert(
    tx: Transaction,
    ownerId: string,
    id: string,
    values: CameraValues
  ) {
    await tx.insert(cameras).values({ ...values, ownerId, id });
  }

  async update(
    tx: Transaction,
    ownerId: string,
    id: string,
    values: CameraValues
  ) {
    await tx
      .update(cameras)
      .set({ ...values, version: sql`${cameras.version} + 1` })
      .where(
        and(
          eq(cameras.ownerId, ownerId),
          eq(cameras.id, id),
          isNull(cameras.deletedAt)
        )
      );
  }

  // Soft delete: the row stays, with deleted_at set, and drops out of every query.
  async delete(tx: Transaction, ownerId: string, id: string) {
    await tx
      .update(cameras)
      .set({ deletedAt: sql`now()` })
      .where(
        and(
          eq(cameras.ownerId, ownerId),
          eq(cameras.id, id),
          isNull(cameras.deletedAt)
        )
      );
  }
}
