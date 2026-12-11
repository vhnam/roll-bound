import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';

import type { Database, Executor } from '#/core/database/database.constants';
import { cameras } from '#/modules/gear/cameras/cameras.table';
import { lenses } from '#/modules/gear/lenses/lenses.table';

import { mounts } from './mounts.table';

export type MountValues = { name: string; description: string | null };

const mountColumns = {
  id: mounts.id,
  name: mounts.name,
  description: mounts.description,
};

// The cameras and lenses of every account that have the mount, deleted ones excluded.
const gearCount = sql<number>`(
  select count(*)::int from ${cameras}
    where ${cameras.mountId} = ${mounts.id} and ${cameras.deletedAt} is null
) + (
  select count(*)::int from ${lenses}
    where ${lenses.mountId} = ${mounts.id} and ${lenses.deletedAt} is null
)`;

@Injectable()
export class MountsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // Locked for the writer's transaction, so a mount can't be deleted under a save.
  // A deleted mount is not found, so gear can't choose it.
  async exists(executor: Executor, mountId: string) {
    const [mount] = await executor
      .select({ id: mounts.id })
      .from(mounts)
      .where(and(eq(mounts.id, mountId), isNull(mounts.deletedAt)))
      .for('share');
    return !!mount;
  }

  // Every mount that isn't deleted, by name and ID. Names compare ignoring case.
  findAll() {
    return this.db
      .select(mountColumns)
      .from(mounts)
      .where(isNull(mounts.deletedAt))
      .orderBy(asc(sql`lower(${mounts.name})`), asc(mounts.id));
  }

  findAllAdmin() {
    return this.db
      .select({ ...mountColumns, version: mounts.version, gearCount })
      .from(mounts)
      .where(isNull(mounts.deletedAt))
      .orderBy(asc(sql`lower(${mounts.name})`), asc(mounts.id));
  }

  async findOneAdmin(id: string, executor: Executor = this.db) {
    const [mount] = await executor
      .select({ ...mountColumns, version: mounts.version, gearCount })
      .from(mounts)
      .where(and(eq(mounts.id, id), isNull(mounts.deletedAt)));
    return mount;
  }

  async insert(executor: Executor, id: string, values: MountValues) {
    await executor.insert(mounts).values({ id, ...values });
  }

  // Locks the row so the version check and the write see the same mount.
  async lock(executor: Executor, id: string) {
    const [mount] = await executor
      .select({ id: mounts.id, version: mounts.version })
      .from(mounts)
      .where(and(eq(mounts.id, id), isNull(mounts.deletedAt)))
      .for('update');
    return mount;
  }

  async update(executor: Executor, id: string, values: MountValues) {
    await executor
      .update(mounts)
      .set({ ...values, version: sql`${mounts.version} + 1` })
      .where(eq(mounts.id, id));
  }

  async softDelete(executor: Executor, id: string) {
    await executor
      .update(mounts)
      .set({ deletedAt: new Date() })
      .where(eq(mounts.id, id));
  }

  async countGear(executor: Executor, id: string) {
    const [row] = await executor
      .select({ count: gearCount })
      .from(mounts)
      .where(eq(mounts.id, id));
    return row?.count ?? 0;
  }
}
