import { randomInt } from 'node:crypto';

import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, isNull, or, sql } from 'drizzle-orm';

import {
  type FilmRollAction,
  type CreateFilmRolls,
  ERROR_CODES,
  FILM_ROLL_ACTIONS_BY_STATUS,
  MOTION_PICTURE_FILM_FORMATS,
  STILL_FILM_FORMATS,
  type UpdateFilmRoll,
} from '@roll-bound/contracts';

import type { Database, Transaction } from '#/core/database/database.constants';
import { ApiError, invalidInput } from '#/core/http/api-error';
import { filmStocks } from '#/modules/film-stocks/film-stocks.table';
import { CamerasRepository } from '#/modules/gear/cameras/cameras.repository';

import { filmRolls, filmRollSessions } from './film-rolls.table';

const notFound = () =>
  new ApiError(
    HttpStatus.NOT_FOUND,
    ERROR_CODES.NOT_FOUND,
    'This roll was not found.'
  );
const stale = () =>
  new ApiError(
    HttpStatus.CONFLICT,
    ERROR_CODES.STALE_VERSION,
    'This roll was changed since you opened it.'
  );
const idInUse = () =>
  new ApiError(
    HttpStatus.CONFLICT,
    ERROR_CODES.ID_IN_USE,
    'A roll with this ID already exists.'
  );

function cameraAccepts(cameraFormat: string, rollFormat: string) {
  return (
    cameraFormat === 'perBack' ||
    cameraFormat === 'other' ||
    cameraFormat === rollFormat ||
    (cameraFormat === '35mm' && rollFormat === '135')
  );
}

@Injectable()
export class FilmRollsService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly cameras: CamerasRepository
  ) {}
  private toResponse(
    roll: typeof filmRolls.$inferSelect,
    stock: typeof filmStocks.$inferSelect,
    session: typeof filmRollSessions.$inferSelect | null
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
      .select({ roll: filmRolls, stock: filmStocks, session: filmRollSessions })
      .from(filmRolls)
      .innerJoin(filmStocks, eq(filmRolls.filmStockId, filmStocks.id))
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
        rows.map(({ roll, stock, session }) =>
          this.toResponse(roll, stock, session)
        )
      );
  }
  async find(ownerId: string, id: string) {
    const [result] = await this.db
      .select({ roll: filmRolls, stock: filmStocks, session: filmRollSessions })
      .from(filmRolls)
      .innerJoin(filmStocks, eq(filmRolls.filmStockId, filmStocks.id))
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
    if (!result) throw notFound();
    return this.toResponse(result.roll, result.stock, result.session);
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
    const formats =
      stock.formatFamily === 'still'
        ? stock.formats.length
          ? stock.formats
          : STILL_FILM_FORMATS
        : stock.motionPictureFormats.length
          ? stock.motionPictureFormats
          : MOTION_PICTURE_FILM_FORMATS;
    if (!(formats as readonly string[]).includes(format))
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
          if (existing) throw idInUse();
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
      if (!roll) throw notFound();
      if (roll.version !== expectedVersion) throw stale();
      await this.validateStock(
        transaction,
        ownerId,
        fields.filmStockId,
        fields.format,
        roll
      );
      if (roll.status === 'loaded') {
        const [openSession] = await transaction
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
        if (!openSession) throw new Error('Loaded roll has no open session.');
        const camera = await this.cameras.captureForRoll(
          transaction,
          ownerId,
          openSession.cameraId
        );
        if (!camera || !cameraAccepts(camera.format, fields.format))
          throw invalidInput({
            format: 'The loaded camera is not compatible with this format.',
          });
      }
      if (loading !== undefined) {
        const [saved] = await transaction
          .select()
          .from(filmRollSessions)
          .where(
            and(
              eq(filmRollSessions.ownerId, ownerId),
              eq(filmRollSessions.rollId, id),
              isNull(filmRollSessions.deletedAt)
            )
          );
        if (saved && !loading)
          throw invalidInput({
            loading: 'A saved loading record cannot be removed.',
          });
        if (saved && loading && saved.cameraId !== loading.cameraId)
          throw invalidInput({
            cameraId: 'The camera on a saved loading record cannot be changed.',
          });
        if (!saved && loading)
          throw invalidInput({
            cameraId: 'A loading record cannot be added here yet.',
          });
        if (saved && loading) {
          if (saved.open && loading.unloadedDate)
            throw invalidInput({
              unloadedDate:
                'An open loading record cannot have an unloaded date.',
            });
          if (
            loading.loadedDate &&
            loading.unloadedDate &&
            loading.unloadedDate < loading.loadedDate
          )
            throw invalidInput({
              unloadedDate: 'Enter a date on or after the loaded date.',
            });
          await transaction
            .update(filmRollSessions)
            .set({
              loadedDate: loading.loadedDate,
              unloadedDate: loading.unloadedDate,
              exposedFrames: loading.exposedFrames,
              shootingNotes: loading.shootingNotes,
            })
            .where(
              and(
                eq(filmRollSessions.ownerId, ownerId),
                eq(filmRollSessions.id, saved.id),
                isNull(filmRollSessions.deletedAt)
              )
            );
        }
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
    if (!(await this.cameras.findOne(ownerId, id))) throw notFound();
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
      if (!roll) throw notFound();
      if (roll.version !== input.expectedVersion) throw stale();
      if (
        !(
          FILM_ROLL_ACTIONS_BY_STATUS[
            roll.status as keyof typeof FILM_ROLL_ACTIONS_BY_STATUS
          ] as readonly string[]
        ).includes(input.action)
      )
        throw new ApiError(
          HttpStatus.CONFLICT,
          'INVALID_STATUS',
          'This action is not available.'
        );
      if (input.action === 'discard' || input.action === 'returnToStock') {
        if (input.action === 'discard' && roll.status === 'loaded') {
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
          if (!session) throw new Error('Loaded roll has no open session.');
          await this.cameras.captureForRoll(
            transaction,
            ownerId,
            session.cameraId
          );
          await transaction
            .update(filmRollSessions)
            .set({
              open: false,
              unloadedDate:
                input.unloadedDate ?? new Date().toISOString().slice(0, 10),
            })
            .where(
              and(
                eq(filmRollSessions.ownerId, ownerId),
                eq(filmRollSessions.id, session.id),
                isNull(filmRollSessions.deletedAt)
              )
            );
        }
        const notes =
          input.action === 'discard'
            ? [roll.notes, input.reason].filter(Boolean).join('\n\n')
            : roll.notes;
        if (notes && notes.length > 2000)
          throw invalidInput({
            reason:
              'The notes and this reason together exceed 2,000 characters. Shorten the reason, or shorten the roll’s notes first.',
          });
        await transaction
          .update(filmRolls)
          .set({
            status: input.action === 'discard' ? 'discarded' : 'inStock',
            notes,
            version: sql`${filmRolls.version} + 1`,
          })
          .where(
            and(
              eq(filmRolls.ownerId, ownerId),
              eq(filmRolls.id, id),
              isNull(filmRolls.deletedAt)
            )
          );
        return;
      }
      if (input.action === 'unload') {
        if (roll.status !== 'loaded')
          throw new ApiError(
            HttpStatus.CONFLICT,
            'INVALID_STATUS',
            'This action is not available.'
          );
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
        if (!session) throw new Error('Loaded roll has no open session.');
        if (
          input.unloadedDate &&
          session.loadedDate &&
          input.unloadedDate < session.loadedDate
        )
          throw invalidInput({
            unloadedDate: 'Enter a date on or after the loaded date.',
          });
        await this.cameras.captureForRoll(
          transaction,
          ownerId,
          session.cameraId
        );
        await transaction
          .update(filmRollSessions)
          .set({
            open: false,
            unloadedDate: input.unloadedDate,
            exposedFrames: input.exposedFrames,
            shootingNotes: input.shootingNotes,
          })
          .where(
            and(
              eq(filmRollSessions.ownerId, ownerId),
              eq(filmRollSessions.id, session.id),
              isNull(filmRollSessions.deletedAt)
            )
          );
        await transaction
          .update(filmRolls)
          .set({ status: 'exposed', version: sql`${filmRolls.version} + 1` })
          .where(
            and(
              eq(filmRolls.ownerId, ownerId),
              eq(filmRolls.id, id),
              isNull(filmRolls.deletedAt)
            )
          );
        return;
      }
      if (input.action !== 'load' || roll.status !== 'inStock')
        throw new ApiError(
          HttpStatus.CONFLICT,
          'INVALID_STATUS',
          'This action is not available.'
        );
      const camera = await this.cameras.captureForRoll(
        transaction,
        ownerId,
        input.cameraId
      );
      const compatible = camera && cameraAccepts(camera.format, roll.format);
      if (!camera || camera.ownership !== 'owned' || !compatible)
        throw invalidInput({ cameraId: 'Choose an owned compatible camera.' });
      const [open] = await transaction
        .select()
        .from(filmRollSessions)
        .where(
          and(
            eq(filmRollSessions.ownerId, ownerId),
            eq(filmRollSessions.cameraId, camera.id),
            eq(filmRollSessions.open, true),
            isNull(filmRollSessions.deletedAt)
          )
        );
      if (open)
        throw new ApiError(
          HttpStatus.CONFLICT,
          'CAMERA_IN_USE',
          'This camera already has a roll loaded.'
        );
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
      if (!inserted.length) throw idInUse();
      await transaction
        .update(filmRolls)
        .set({
          status: 'loaded',
          shootingIso: input.shootingIso,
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
      if (!roll) throw notFound();
      if (roll.version !== expectedVersion) throw stale();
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
