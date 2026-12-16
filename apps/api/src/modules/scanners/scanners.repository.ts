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
import {
  filmRolls,
  filmRollScans,
} from '#/modules/film-rolls/film-rolls.table';
import { labScanners } from '#/modules/labs/lab-scanners.table';
import { labs } from '#/modules/labs/labs.table';

import { scanners } from './scanners.table';

const {
  ownerId: _ownerId,
  createdAt: _createdAt,
  updatedAt: _updatedAt,
  deletedAt: _deletedAt,
  ...scannerColumns
} = getColumns(scanners);

export type ScannerValues = Omit<
  typeof scanners.$inferInsert,
  | 'id'
  | 'scope'
  | 'ownerId'
  | 'version'
  | 'createdAt'
  | 'updatedAt'
  | 'deletedAt'
>;

const byName = [asc(sql`lower(${scanners.name})`), asc(scanners.id)];

@Injectable()
export class ScannersRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  findAll(ownerId: string) {
    return this.db
      .select(scannerColumns)
      .from(scanners)
      .where(listScope(scanners, ownerId))
      .orderBy(...byName);
  }

  findAllPublic() {
    return this.db
      .select({
        ...scannerColumns,
        labCount: sql<number>`(select count(*)::int from ${labScanners} inner join ${labs} on ${labs.id} = ${labScanners.labId} where ${labScanners.scannerId} = ${scanners.id} and ${labScanners.deletedAt} is null and ${labs.deletedAt} is null)`,
        scanCount: sql<number>`(select count(*)::int from ${filmRollScans} inner join ${filmRolls} on ${filmRolls.id} = ${filmRollScans.rollId} and ${filmRolls.ownerId} = ${filmRollScans.ownerId} where ${filmRollScans.scannerId} = ${scanners.id} and ${filmRollScans.deletedAt} is null and ${filmRolls.deletedAt} is null)`,
      })
      .from(scanners)
      .where(and(isNull(scanners.deletedAt), eq(scanners.scope, 'public')))
      .orderBy(...byName);
  }

  async findOne(
    ownerId: string | null,
    id: string,
    executor: Executor = this.db
  ) {
    const [scanner] = await executor
      .select(scannerColumns)
      .from(scanners)
      .where(
        and(
          eq(scanners.id, id),
          isNull(scanners.deletedAt),
          visibleScope(scanners, ownerId)
        )
      );
    return scanner;
  }

  async lock(executor: Transaction, ownerId: string | null, id: string) {
    const [scanner] = await executor
      .select({ version: scanners.version })
      .from(scanners)
      .where(
        and(
          eq(scanners.id, id),
          writableScope(scanners, ownerId),
          isNull(scanners.deletedAt)
        )
      )
      .for('update');
    return scanner;
  }

  async insert(
    executor: Transaction,
    ownerId: string | null,
    id: string,
    values: ScannerValues
  ) {
    await executor.insert(scanners).values({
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
    values: ScannerValues & { status: string }
  ) {
    await executor
      .update(scanners)
      .set({ ...values, version: sql`${scanners.version} + 1` })
      .where(
        and(
          eq(scanners.id, id),
          writableScope(scanners, ownerId),
          isNull(scanners.deletedAt)
        )
      );
  }
}
