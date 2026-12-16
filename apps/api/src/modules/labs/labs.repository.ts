import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, getColumns, isNull, sql } from 'drizzle-orm';

import {
  listScope,
  visibleScope,
  writableScope,
} from '#/core/database/catalog-scope';
import type {
  Database,
  Executor,
  Transaction,
} from '#/core/database/database.constants';

import { labs } from './labs.table';

const {
  ownerId: _ownerId,
  createdAt: _createdAt,
  updatedAt: _updatedAt,
  deletedAt: _deletedAt,
  ...labColumns
} = getColumns(labs);

export type LabValues = Omit<
  typeof labs.$inferInsert,
  | 'id'
  | 'scope'
  | 'ownerId'
  | 'version'
  | 'createdAt'
  | 'updatedAt'
  | 'deletedAt'
>;

const byName = [asc(sql`lower(${labs.name})`), asc(labs.id)];

@Injectable()
export class LabsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  findAll(ownerId: string) {
    return this.db
      .select(labColumns)
      .from(labs)
      .where(listScope(labs, ownerId))
      .orderBy(...byName);
  }

  findAllPublic() {
    return this.db
      .select(labColumns)
      .from(labs)
      .where(and(isNull(labs.deletedAt), eq(labs.scope, 'public')))
      .orderBy(...byName);
  }

  async findOne(
    ownerId: string | null,
    id: string,
    executor: Executor = this.db
  ) {
    const [lab] = await executor
      .select(labColumns)
      .from(labs)
      .where(
        and(
          eq(labs.id, id),
          isNull(labs.deletedAt),
          visibleScope(labs, ownerId)
        )
      );
    return lab;
  }

  async lock(executor: Transaction, ownerId: string | null, id: string) {
    const [lab] = await executor
      .select({ version: labs.version })
      .from(labs)
      .where(
        and(
          eq(labs.id, id),
          writableScope(labs, ownerId),
          isNull(labs.deletedAt)
        )
      )
      .for('update');
    return lab;
  }

  async insert(
    executor: Transaction,
    ownerId: string | null,
    id: string,
    values: LabValues
  ) {
    await executor.insert(labs).values({
      ...values,
      id,
      scope: ownerId === null ? 'public' : 'personal',
      ownerId,
    });
  }

  async update(
    executor: Transaction,
    ownerId: string | null,
    id: string,
    values: LabValues & { status: string }
  ) {
    await executor
      .update(labs)
      .set({ ...values, version: sql`${labs.version} + 1` })
      .where(
        and(
          eq(labs.id, id),
          writableScope(labs, ownerId),
          isNull(labs.deletedAt)
        )
      );
  }
}
