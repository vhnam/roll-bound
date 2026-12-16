import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, inArray, getColumns, isNull, sql } from 'drizzle-orm';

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
import { scanners } from '#/modules/scanners/scanners.table';

import { labPreferences } from './lab-preferences.table';
import { labScanners } from './lab-scanners.table';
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

const preferenceColumns = {
  labId: labPreferences.labId,
  favorite: labPreferences.favorite,
  notes: labPreferences.notes,
  version: labPreferences.version,
};

const ownPreferences = (ownerId: string) =>
  and(eq(labPreferences.ownerId, ownerId), isNull(labPreferences.deletedAt));

export type PreferenceValues = { favorite?: boolean; notes?: string | null };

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
      .select({
        ...labColumns,
        // A roll counts once, however many of its development and scans name the lab.
        rollCount: sql<number>`(select count(*)::int from ${filmRolls} where ${filmRolls.deletedAt} is null and (${filmRolls.developmentLabId} = ${labs.id} or exists (select 1 from ${filmRollScans} where ${filmRollScans.ownerId} = ${filmRolls.ownerId} and ${filmRollScans.rollId} = ${filmRolls.id} and ${filmRollScans.labId} = ${labs.id} and ${filmRollScans.deletedAt} is null)))`,
      })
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

  async scannerModels(labIds: string[], executor: Executor = this.db) {
    return executor
      .select({
        labId: labScanners.labId,
        id: scanners.id,
        name: scanners.name,
        status: scanners.status,
      })
      .from(labScanners)
      .innerJoin(scanners, eq(labScanners.scannerId, scanners.id))
      .where(
        and(
          inArray(labScanners.labId, labIds),
          isNull(labScanners.deletedAt),
          isNull(scanners.deletedAt)
        )
      );
  }

  async setScanners(
    executor: Transaction,
    labId: string,
    scannerIds: string[]
  ) {
    await executor
      .update(labScanners)
      .set({ deletedAt: new Date() })
      .where(and(eq(labScanners.labId, labId), isNull(labScanners.deletedAt)));
    for (const scannerId of scannerIds) {
      await executor
        .insert(labScanners)
        .values({ labId, scannerId })
        .onConflictDoUpdate({
          target: [labScanners.labId, labScanners.scannerId],
          set: { deletedAt: null },
        });
    }
  }

  findPreferences(ownerId: string) {
    return this.db
      .select(preferenceColumns)
      .from(labPreferences)
      .where(ownPreferences(ownerId));
  }

  async findPreference(
    ownerId: string,
    labId: string,
    executor: Executor = this.db
  ) {
    const [preference] = await executor
      .select(preferenceColumns)
      .from(labPreferences)
      .where(and(ownPreferences(ownerId), eq(labPreferences.labId, labId)));
    return preference;
  }

  async lockPreference(executor: Transaction, ownerId: string, labId: string) {
    const [preference] = await executor
      .select({ version: labPreferences.version })
      .from(labPreferences)
      .where(and(ownPreferences(ownerId), eq(labPreferences.labId, labId)))
      .for('update');
    return preference;
  }

  async insertPreference(
    executor: Transaction,
    ownerId: string,
    labId: string,
    values: PreferenceValues
  ) {
    await executor.insert(labPreferences).values({ ...values, ownerId, labId });
  }

  async updatePreference(
    executor: Transaction,
    ownerId: string,
    labId: string,
    values: PreferenceValues
  ) {
    await executor
      .update(labPreferences)
      .set({ ...values, version: sql`${labPreferences.version} + 1` })
      .where(and(ownPreferences(ownerId), eq(labPreferences.labId, labId)));
  }
}
