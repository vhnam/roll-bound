import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, getTableColumns, isNull, sql } from 'drizzle-orm';

import type {
  Database,
  Executor,
  Transaction,
} from '#/core/database/database.constants';
import { mounts } from '#/modules/gear/mounts/mounts.table';

import { lenses } from './lenses.table';

// The owner and the timestamps stay out of the wire shape (the spec's record).
const {
  ownerId: _ownerId,
  createdAt: _createdAt,
  updatedAt: _updatedAt,
  deletedAt: _deletedAt,
  ...lensColumns
} = getTableColumns(lenses);

export type LensRow = Awaited<ReturnType<LensesRepository['findAll']>>[number];
export type LensValues = Omit<
  typeof lenses.$inferInsert,
  | 'ownerId'
  | 'id'
  | 'version'
  | 'everUsedOnRoll'
  | 'createdAt'
  | 'updatedAt'
  | 'deletedAt'
>;

// Every query is scoped by owner and skips soft-deleted rows: another owner's lens is simply not found.
@Injectable()
export class LensesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  private select(executor: Executor) {
    return executor
      .select({ ...lensColumns, mountName: mounts.name })
      .from(lenses)
      .leftJoin(mounts, eq(mounts.id, lenses.mountId));
  }

  findAll(ownerId: string) {
    return this.select(this.db)
      .where(and(eq(lenses.ownerId, ownerId), isNull(lenses.deletedAt)))
      .orderBy(asc(lenses.brand), asc(lenses.model), asc(lenses.id));
  }

  async findOne(ownerId: string, id: string, executor: Executor = this.db) {
    const [lens] = await this.select(executor).where(
      and(
        eq(lenses.ownerId, ownerId),
        eq(lenses.id, id),
        isNull(lenses.deletedAt)
      )
    );
    return lens;
  }

  // Locks the row until the transaction ends, so edits and deletion of one lens
  // run one after another and each sees the other's version.
  async lock(tx: Transaction, ownerId: string, id: string) {
    const [lens] = await tx
      .select({
        version: lenses.version,
        mountId: lenses.mountId,
        everUsedOnRoll: lenses.everUsedOnRoll,
      })
      .from(lenses)
      .where(
        and(
          eq(lenses.ownerId, ownerId),
          eq(lenses.id, id),
          isNull(lenses.deletedAt)
        )
      )
      .for('update');
    return lens;
  }

  async captureForRoll(tx: Transaction, ownerId: string, id: string) {
    const [lens] = await tx
      .select()
      .from(lenses)
      .where(
        and(
          eq(lenses.ownerId, ownerId),
          eq(lenses.id, id),
          isNull(lenses.deletedAt)
        )
      )
      .for('update');
    return lens;
  }

  async markUsedOnRoll(tx: Transaction, ownerId: string, id: string) {
    await tx
      .update(lenses)
      .set({ everUsedOnRoll: true })
      .where(
        and(
          eq(lenses.ownerId, ownerId),
          eq(lenses.id, id),
          isNull(lenses.deletedAt)
        )
      );
  }

  async exists(tx: Transaction, ownerId: string, id: string) {
    return (await this.lock(tx, ownerId, id)) !== undefined;
  }

  async insert(
    tx: Transaction,
    ownerId: string,
    id: string,
    values: LensValues
  ) {
    await tx.insert(lenses).values({ ...values, ownerId, id });
  }

  async update(
    tx: Transaction,
    ownerId: string,
    id: string,
    values: LensValues
  ) {
    await tx
      .update(lenses)
      .set({ ...values, version: sql`${lenses.version} + 1` })
      .where(
        and(
          eq(lenses.ownerId, ownerId),
          eq(lenses.id, id),
          isNull(lenses.deletedAt)
        )
      );
  }

  // Soft delete: the row stays, with deleted_at set, and drops out of every query.
  async delete(tx: Transaction, ownerId: string, id: string) {
    await tx
      .update(lenses)
      .set({ deletedAt: sql`now()` })
      .where(
        and(
          eq(lenses.ownerId, ownerId),
          eq(lenses.id, id),
          isNull(lenses.deletedAt)
        )
      );
  }
}
