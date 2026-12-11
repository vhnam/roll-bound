import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

import type { Database, Executor } from '#/core/database/database.constants';

import { mountNames, mounts } from './mounts.table';

const primaryName = alias(mountNames, 'primary_name');
const aliasName = alias(mountNames, 'alias_name');

@Injectable()
export class MountsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  // Locked for the writer's transaction, so a mount can't be retired under a save.
  // A deleted mount is not found, so gear can't choose it.
  async findForWrite(executor: Executor, mountId: string) {
    const [mount] = await executor
      .select({ status: mounts.status, formats: mounts.formats })
      .from(mounts)
      .where(and(eq(mounts.id, mountId), isNull(mounts.deletedAt)))
      .for('share');
    return mount;
  }

  // Every mount that isn't deleted, active and retired, by position, name and ID.
  findAll() {
    return this.db
      .select({
        id: mounts.id,
        name: primaryName.displayName,
        description: mounts.description,
        aliases: sql<string[]>`coalesce(
          array_agg(${aliasName.displayName} order by ${aliasName.normalizedName})
            filter (where ${aliasName.normalizedName} is not null),
          '{}'
        )`,
        formats: mounts.formats,
        position: mounts.position,
        status: mounts.status,
        version: mounts.version,
      })
      .from(mounts)
      .innerJoin(
        primaryName,
        and(
          eq(primaryName.mountId, mounts.id),
          eq(primaryName.isPrimary, true),
          isNull(primaryName.deletedAt)
        )
      )
      .leftJoin(
        aliasName,
        and(
          eq(aliasName.mountId, mounts.id),
          eq(aliasName.isPrimary, false),
          isNull(aliasName.deletedAt)
        )
      )
      .where(isNull(mounts.deletedAt))
      .groupBy(mounts.id, primaryName.displayName)
      .orderBy(
        asc(mounts.position),
        asc(primaryName.displayName),
        asc(mounts.id)
      );
  }
}
