import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm';

import {
  type CreateLabReceipt,
  type LabReceipt,
  type UpdateLabReceipt,
} from '@roll-bound/contracts';

import type { Database, Transaction } from '#/core/database/database.constants';
import {
  idInUse,
  invalidInput,
  notFound,
  staleVersion,
} from '#/core/http/api-error';
import { filmRolls } from '#/modules/film-rolls/film-rolls.table';
import { assertLabChoice } from '#/modules/labs/lab-choice';
import { labs } from '#/modules/labs/labs.table';

import { labReceipts } from './lab-receipts.table';

/** A receipt the owner has not deleted. */
const liveReceipt = (ownerId: string, id: string) =>
  and(
    eq(labReceipts.ownerId, ownerId),
    eq(labReceipts.id, id),
    isNull(labReceipts.deletedAt)
  );

/** Rolls of the owner that still exist, among those named. */
const liveRolls = (ownerId: string, ids: string[]) =>
  and(
    eq(filmRolls.ownerId, ownerId),
    inArray(filmRolls.id, ids),
    isNull(filmRolls.deletedAt)
  );

@Injectable()
export class LabReceiptsService {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  list(ownerId: string) {
    return this.read(
      ownerId,
      and(eq(labReceipts.ownerId, ownerId), isNull(labReceipts.deletedAt))
    );
  }

  async findOne(ownerId: string, id: string) {
    const [receipt] = await this.read(ownerId, liveReceipt(ownerId, id));
    if (!receipt) throw notFound('receipt');
    return receipt;
  }

  private async read(
    ownerId: string,
    where: ReturnType<typeof and>
  ): Promise<LabReceipt[]> {
    const rows = await this.db
      .select({
        receipt: labReceipts,
        labName: labs.name,
        labStatus: labs.status,
      })
      .from(labReceipts)
      .leftJoin(labs, eq(labReceipts.labId, labs.id))
      .where(where)
      .orderBy(
        sql`${labReceipts.date} desc nulls last`,
        desc(labReceipts.createdAt)
      );
    const named = rows.flatMap(({ receipt }) => receipt.rollIds);
    const existing = new Set(
      (
        await this.db
          .select({ id: filmRolls.id })
          .from(filmRolls)
          .where(liveRolls(ownerId, named))
      ).map((roll) => roll.id)
    );
    const exists = (id: string) => existing.has(id);
    return rows.map(({ receipt, labName, labStatus }) => ({
      id: receipt.id,
      total: receipt.total,
      date: receipt.date,
      labId: receipt.labId,
      orderCode: receipt.orderCode,
      rollIds: receipt.rollIds.filter(exists),
      lines: receipt.lines.map((line) => ({
        ...line,
        // Lines saved before these fields existed have neither.
        title: line.title ?? null,
        description: line.description ?? null,
        rollIds: line.rollIds.filter(exists),
      })),
      labName,
      // The labs table check keeps the status inside the contract's list.
      labStatus: labStatus as LabReceipt['labStatus'],
      version: receipt.version,
      createdAt: receipt.createdAt.toISOString(),
    }));
  }

  /** Refuses rolls and a lab that the receipt cannot name, and locks them until it is written. */
  private async assertChoices(
    transaction: Transaction,
    ownerId: string,
    { rollIds, labId }: Pick<CreateLabReceipt, 'rollIds' | 'labId'>,
    currentLabId?: string | null
  ) {
    const rolls = await transaction
      .select({ id: filmRolls.id })
      .from(filmRolls)
      .where(liveRolls(ownerId, rollIds))
      .for('share');
    if (rolls.length !== rollIds.length)
      throw invalidInput({ rollIds: 'Choose your own rolls.' });
    if (labId)
      await assertLabChoice(transaction, ownerId, 'labId', labId, currentLabId);
  }

  async create(ownerId: string, input: CreateLabReceipt) {
    await this.db.transaction(async (transaction) => {
      // The ID first: a retried create answers ID_IN_USE even if a choice it
      // names has gone since. A deleted receipt keeps its row and its ID.
      const [used] = await transaction
        .select({ id: labReceipts.id })
        .from(labReceipts)
        .where(
          and(eq(labReceipts.ownerId, ownerId), eq(labReceipts.id, input.id))
        );
      if (used) throw idInUse('receipt');
      await this.assertChoices(transaction, ownerId, input);
      const inserted = await transaction
        .insert(labReceipts)
        .values({ ...input, ownerId })
        .onConflictDoNothing()
        .returning({ id: labReceipts.id });
      if (!inserted.length) throw idInUse('receipt');
    });
    return this.findOne(ownerId, input.id);
  }

  async update(
    ownerId: string,
    id: string,
    { expectedVersion, ...input }: UpdateLabReceipt
  ) {
    await this.db.transaction(async (transaction) => {
      const current = await this.lock(
        transaction,
        ownerId,
        id,
        expectedVersion
      );
      await this.assertChoices(transaction, ownerId, input, current.labId);
      await transaction
        .update(labReceipts)
        .set({ ...input, version: sql`${labReceipts.version} + 1` })
        .where(liveReceipt(ownerId, id));
    });
    return this.findOne(ownerId, id);
  }

  async delete(ownerId: string, id: string, expectedVersion: number) {
    await this.db.transaction(async (transaction) => {
      await this.lock(transaction, ownerId, id, expectedVersion);
      await transaction
        .update(labReceipts)
        .set({ deletedAt: new Date() })
        .where(liveReceipt(ownerId, id));
    });
    return { id };
  }

  private async lock(
    transaction: Transaction,
    ownerId: string,
    id: string,
    expectedVersion: number
  ) {
    const [receipt] = await transaction
      .select()
      .from(labReceipts)
      .where(liveReceipt(ownerId, id))
      .for('update');
    if (!receipt) throw notFound('receipt');
    if (receipt.version !== expectedVersion) throw staleVersion('receipt');
    return receipt;
  }
}
