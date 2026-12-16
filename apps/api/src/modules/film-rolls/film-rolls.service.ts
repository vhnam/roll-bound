import { randomInt } from 'node:crypto';

import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, isNull, or, type SQL, sql } from 'drizzle-orm';

import {
  type FilmRollAction,
  type CreateFilmRolls,
  formatsOfStock,
  type UpdateFilmRoll,
} from '@roll-bound/contracts';

import type { Database, Transaction } from '#/core/database/database.constants';
import {
  idInUse,
  invalidInput,
  notFound,
  staleVersion,
} from '#/core/http/api-error';
import { filmStocks } from '#/modules/film-stocks/film-stocks.table';
import { CamerasRepository } from '#/modules/gear/cameras/cameras.repository';
import { assertLabChoice } from '#/modules/labs/lab-choice';
import { labs } from '#/modules/labs/labs.table';

import { planAction, planUpdate } from './film-roll-lifecycle';
import { filmRolls, filmRollSessions } from './film-rolls.table';

@Injectable()
export class FilmRollsService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly cameras: CamerasRepository
  ) {}
  private toResponse(
    roll: typeof filmRolls.$inferSelect,
    stock: typeof filmStocks.$inferSelect,
    session: typeof filmRollSessions.$inferSelect | null,
    labName: string | null
  ) {
    const {
      ownerId: _ownerId,
      createdAt,
      updatedAt: _updatedAt,
      deletedAt: _deletedAt,
      ...fields
    } = roll;
    return {
      ...fields,
      developmentLabName: labName,
      loading: session && {
        id: session.id,
        cameraId: session.cameraId,
        cameraTitle: session.cameraTitle,
        cameraFormat: session.cameraFormat,
        loadedDate: session.loadedDate,
        unloadedDate: session.unloadedDate,
        exposedFrames: session.exposedFrames,
        shootingNotes: session.shootingNotes,
        open: session.open,
      },
      createdAt: createdAt.toISOString(),
      stock: {
        id: stock.id,
        brand: stock.brand,
        name: stock.name,
        manufacturer: stock.manufacturer,
        filmType: stock.filmType,
        status: stock.status,
      },
    };
  }
  async list(ownerId: string) {
    return this.db
      .select({
        roll: filmRolls,
        stock: filmStocks,
        session: filmRollSessions,
        labName: labs.name,
      })
      .from(filmRolls)
      .innerJoin(filmStocks, eq(filmRolls.filmStockId, filmStocks.id))
      .leftJoin(labs, eq(filmRolls.developmentLabId, labs.id))
      .leftJoin(
        filmRollSessions,
        and(
          eq(filmRollSessions.ownerId, filmRolls.ownerId),
          eq(filmRollSessions.rollId, filmRolls.id),
          isNull(filmRollSessions.deletedAt)
        )
      )
      .where(and(eq(filmRolls.ownerId, ownerId), isNull(filmRolls.deletedAt)))
      .then((rows) =>
        rows.map(({ roll, stock, session, labName }) =>
          this.toResponse(roll, stock, session, labName)
        )
      );
  }
  async find(ownerId: string, id: string) {
    const [result] = await this.db
      .select({
        roll: filmRolls,
        stock: filmStocks,
        session: filmRollSessions,
        labName: labs.name,
      })
      .from(filmRolls)
      .innerJoin(filmStocks, eq(filmRolls.filmStockId, filmStocks.id))
      .leftJoin(labs, eq(filmRolls.developmentLabId, labs.id))
      .leftJoin(
        filmRollSessions,
        and(
          eq(filmRollSessions.ownerId, filmRolls.ownerId),
          eq(filmRollSessions.rollId, filmRolls.id),
          isNull(filmRollSessions.deletedAt)
        )
      )
      .where(
        and(
          eq(filmRolls.ownerId, ownerId),
          eq(filmRolls.id, id),
          isNull(filmRolls.deletedAt)
        )
      );
    if (!result) throw notFound('roll');
    return this.toResponse(
      result.roll,
      result.stock,
      result.session,
      result.labName
    );
  }
  private async validateStock(
    transaction: Transaction,
    ownerId: string,
    stockId: string,
    format: string,
    old?: { filmStockId: string; format: string }
  ) {
    const [stock] = await transaction
      .select()
      .from(filmStocks)
      .where(
        and(
          eq(filmStocks.id, stockId),
          isNull(filmStocks.deletedAt),
          or(eq(filmStocks.scope, 'public'), eq(filmStocks.ownerId, ownerId))
        )
      )
      .for('share');
    if (!stock || (stock.status !== 'active' && old?.filmStockId !== stockId))
      throw invalidInput({ filmStockId: 'Choose an available film stock.' });
    if (old?.filmStockId === stockId && old.format === format) return;
    const formats = formatsOfStock(stock);
    if (!formats.includes(format))
      throw invalidInput({ format: 'Choose a format offered by this stock.' });
  }
  async create(ownerId: string, input: CreateFilmRolls) {
    const { ids, ...fields } = input;
    await this.db.transaction(async (transaction) => {
      await this.validateStock(
        transaction,
        ownerId,
        fields.filmStockId,
        fields.format
      );
      for (const id of ids) {
        let inserted = false;
        for (let attempt = 0; attempt < 10; attempt += 1) {
          const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
          const shortId = Array.from(
            { length: 6 },
            () => alphabet[randomInt(alphabet.length)]
          ).join('');
          const result = await transaction
            .insert(filmRolls)
            .values({ ...fields, ownerId, id, shortId })
            .onConflictDoNothing()
            .returning({ id: filmRolls.id });
          if (result.length) {
            inserted = true;
            break;
          }
          const [existing] = await transaction
            .select({ id: filmRolls.id })
            .from(filmRolls)
            .where(and(eq(filmRolls.ownerId, ownerId), eq(filmRolls.id, id)));
          if (existing) throw idInUse('roll');
        }
        if (!inserted)
          throw new Error('Could not generate a unique roll short ID.');
      }
    });
    return Promise.all(ids.map((id) => this.find(ownerId, id)));
  }
  async update(
    ownerId: string,
    id: string,
    { expectedVersion, loading, ...fields }: UpdateFilmRoll
  ) {
    await this.db.transaction(async (transaction) => {
      const [roll] = await transaction
        .select()
        .from(filmRolls)
        .where(
          and(
            eq(filmRolls.ownerId, ownerId),
            eq(filmRolls.id, id),
            isNull(filmRolls.deletedAt)
          )
        )
        .for('update');
      if (!roll) throw notFound('roll');
      if (roll.version !== expectedVersion) throw staleVersion('roll');
      await this.validateStock(
        transaction,
        ownerId,
        fields.filmStockId,
        fields.format,
        roll
      );
      const [openSession] =
        roll.status === 'loaded'
          ? await transaction
              .select()
              .from(filmRollSessions)
              .where(
                and(
                  eq(filmRollSessions.ownerId, ownerId),
                  eq(filmRollSessions.rollId, id),
                  eq(filmRollSessions.open, true),
                  isNull(filmRollSessions.deletedAt)
                )
              )
          : [];
      const [saved] =
        loading !== undefined
          ? await transaction
              .select()
              .from(filmRollSessions)
              .where(
                and(
                  eq(filmRollSessions.ownerId, ownerId),
                  eq(filmRollSessions.rollId, id),
                  isNull(filmRollSessions.deletedAt)
                )
              )
          : [];
      const plan = planUpdate(
        {
          roll,
          open: openSession
            ? {
                camera: await this.cameras.captureForRoll(
                  transaction,
                  ownerId,
                  openSession.cameraId
                ),
              }
            : null,
          saved: saved ?? null,
        },
        { format: fields.format, loading }
      );
      if (plan.session) {
        const { id: sessionId, ...values } = plan.session;
        await transaction
          .update(filmRollSessions)
          .set(values)
          .where(
            and(
              eq(filmRollSessions.ownerId, ownerId),
              eq(filmRollSessions.id, sessionId),
              isNull(filmRollSessions.deletedAt)
            )
          );
      }

      await transaction
        .update(filmRolls)
        .set({ ...fields, version: sql`${filmRolls.version} + 1` })
        .where(
          and(
            eq(filmRolls.ownerId, ownerId),
            eq(filmRolls.id, id),
            isNull(filmRolls.deletedAt)
          )
        );
    });
    return this.find(ownerId, id);
  }
  async cameraSessions(ownerId: string, id: string) {
    if (!(await this.cameras.findOne(ownerId, id))) throw notFound('roll');
    const rows = await this.db
      .select({ session: filmRollSessions, roll: filmRolls, stock: filmStocks })
      .from(filmRollSessions)
      .innerJoin(
        filmRolls,
        and(
          eq(filmRollSessions.ownerId, filmRolls.ownerId),
          eq(filmRollSessions.rollId, filmRolls.id),
          isNull(filmRolls.deletedAt)
        )
      )
      .innerJoin(filmStocks, eq(filmRolls.filmStockId, filmStocks.id))
      .where(
        and(
          eq(filmRollSessions.ownerId, ownerId),
          eq(filmRollSessions.cameraId, id),
          isNull(filmRollSessions.deletedAt)
        )
      )
      .orderBy(desc(filmRollSessions.open), desc(filmRollSessions.createdAt));
    return rows.map(({ session, roll, stock }) => ({
      id: session.id,
      rollId: roll.id,
      rollTitle: `${stock.brand} ${stock.name} · ${roll.format}`,
      loadedDate: session.loadedDate,
      unloadedDate: session.unloadedDate,
      exposedFrames: session.exposedFrames,
      shootingNotes: session.shootingNotes,
      open: session.open,
    }));
  }
  async action(ownerId: string, id: string, input: FilmRollAction) {
    await this.db.transaction(async (transaction) => {
      const [roll] = await transaction
        .select()
        .from(filmRolls)
        .where(
          and(
            eq(filmRolls.ownerId, ownerId),
            eq(filmRolls.id, id),
            isNull(filmRolls.deletedAt)
          )
        )
        .for('update');
      if (!roll) throw notFound('roll');
      if (roll.version !== input.expectedVersion) throw staleVersion('roll');

      const openSessions = (where: SQL | undefined) =>
        transaction
          .select()
          .from(filmRollSessions)
          .where(
            and(
              eq(filmRollSessions.ownerId, ownerId),
              eq(filmRollSessions.open, true),
              isNull(filmRollSessions.deletedAt),
              where
            )
          );
      const [session] =
        roll.status === 'loaded'
          ? await openSessions(eq(filmRollSessions.rollId, id))
          : [];
      const camera =
        input.action === 'load'
          ? await this.cameras.captureForRoll(
              transaction,
              ownerId,
              input.cameraId
            )
          : undefined;
      const [elsewhere] = camera
        ? await openSessions(eq(filmRollSessions.cameraId, camera.id))
        : [];

      const plan = planAction(
        {
          roll,
          session: session ?? null,
          camera: camera && { ...camera, inUse: !!elsewhere },
          today: new Date().toISOString().slice(0, 10),
        },
        input
      );

      if (plan.closeSession && session) {
        await this.cameras.captureForRoll(
          transaction,
          ownerId,
          session.cameraId
        );
        await transaction
          .update(filmRollSessions)
          .set({ open: false, ...plan.closeSession })
          .where(
            and(
              eq(filmRollSessions.ownerId, ownerId),
              eq(filmRollSessions.id, session.id),
              isNull(filmRollSessions.deletedAt)
            )
          );
      }
      if (input.action === 'load' && camera) {
        await this.cameras.markUsedOnRoll(transaction, ownerId, camera.id);
        const inserted = await transaction
          .insert(filmRollSessions)
          .values({
            ownerId,
            id: input.sessionId,
            rollId: id,
            cameraId: camera.id,
            cameraTitle: camera.nickname ?? `${camera.brand} ${camera.model}`,
            cameraFormat: camera.format,
            loadedDate: input.loadedDate,
            open: true,
          })
          .onConflictDoNothing()
          .returning({ id: filmRollSessions.id });
        if (!inserted.length) throw idInUse('roll');
      }
      const development =
        input.action === 'sendToLab' || input.action === 'markDeveloped'
          ? input
          : null;
      if (development?.developmentLabId) {
        await assertLabChoice(
          transaction,
          ownerId,
          'developmentLabId',
          development.developmentLabId,
          roll.developmentLabId
        );
      }
      if (development?.selfDeveloped && development.developmentLabId)
        throw invalidInput({
          developmentLabId: 'Choose a lab or self-development.',
        });
      if (
        development?.submissionDate &&
        development.developedDate &&
        development.developedDate < development.submissionDate
      )
        throw invalidInput({
          developedDate: 'Enter a date on or after the submission date.',
        });
      await transaction
        .update(filmRolls)
        .set({
          ...(development && {
            developmentLabId: development.developmentLabId,
            selfDeveloped: development.selfDeveloped,
            submissionDate: development.submissionDate,
            process: development.process,
            pushPull: development.pushPull,
            negativeCode: development.negativeCode,
            processingNotes: development.processingNotes,
            developedDate: development.developedDate,
            processingCost: development.processingCost,
          }),
          status: plan.status,
          notes: plan.notes,
          shootingIso: plan.shootingIso,
          version: sql`${filmRolls.version} + 1`,
        })
        .where(
          and(
            eq(filmRolls.ownerId, ownerId),
            eq(filmRolls.id, id),
            isNull(filmRolls.deletedAt)
          )
        );
    });
    return this.find(ownerId, id);
  }
  async delete(ownerId: string, id: string, expectedVersion: number) {
    await this.db.transaction(async (transaction) => {
      const [roll] = await transaction
        .select()
        .from(filmRolls)
        .where(
          and(
            eq(filmRolls.ownerId, ownerId),
            eq(filmRolls.id, id),
            isNull(filmRolls.deletedAt)
          )
        )
        .for('update');
      if (!roll) throw notFound('roll');
      if (roll.version !== expectedVersion) throw staleVersion('roll');
      const [session] = await transaction
        .select()
        .from(filmRollSessions)
        .where(
          and(
            eq(filmRollSessions.ownerId, ownerId),
            eq(filmRollSessions.rollId, id),
            eq(filmRollSessions.open, true),
            isNull(filmRollSessions.deletedAt)
          )
        );
      if (session)
        await this.cameras.captureForRoll(
          transaction,
          ownerId,
          session.cameraId
        );
      await transaction
        .update(filmRollSessions)
        .set({ deletedAt: new Date(), open: false })
        .where(
          and(
            eq(filmRollSessions.ownerId, ownerId),
            eq(filmRollSessions.rollId, id),
            isNull(filmRollSessions.deletedAt)
          )
        );
      await transaction
        .update(filmRolls)
        .set({ deletedAt: new Date() })
        .where(
          and(
            eq(filmRolls.ownerId, ownerId),
            eq(filmRolls.id, id),
            isNull(filmRolls.deletedAt)
          )
        );
    });
    return { id };
  }
}
