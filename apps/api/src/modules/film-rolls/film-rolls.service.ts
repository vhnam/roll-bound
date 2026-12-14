import { randomInt } from 'node:crypto';

import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, isNull, or, sql } from 'drizzle-orm';

import {
  type CreateFilmRolls,
  ERROR_CODES,
  MOTION_PICTURE_FILM_FORMATS,
  STILL_FILM_FORMATS,
  type UpdateFilmRoll,
} from '@roll-bound/contracts';

import type { Database, Transaction } from '#/core/database/database.constants';
import { ApiError, invalidInput } from '#/core/http/api-error';
import { filmStocks } from '#/modules/film-stocks/film-stocks.table';

import { filmRolls } from './film-rolls.table';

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

@Injectable()
export class FilmRollsService {
  constructor(@InjectDrizzle() private readonly db: Database) {}
  private toResponse(
    roll: typeof filmRolls.$inferSelect,
    stock: typeof filmStocks.$inferSelect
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
      .select({ roll: filmRolls, stock: filmStocks })
      .from(filmRolls)
      .innerJoin(filmStocks, eq(filmRolls.filmStockId, filmStocks.id))
      .where(and(eq(filmRolls.ownerId, ownerId), isNull(filmRolls.deletedAt)))
      .then((rows) =>
        rows.map(({ roll, stock }) => this.toResponse(roll, stock))
      );
  }
  async find(ownerId: string, id: string) {
    const [result] = await this.db
      .select({ roll: filmRolls, stock: filmStocks })
      .from(filmRolls)
      .innerJoin(filmStocks, eq(filmRolls.filmStockId, filmStocks.id))
      .where(
        and(
          eq(filmRolls.ownerId, ownerId),
          eq(filmRolls.id, id),
          isNull(filmRolls.deletedAt)
        )
      );
    if (!result) throw notFound();
    return this.toResponse(result.roll, result.stock);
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
    { expectedVersion, ...fields }: UpdateFilmRoll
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
      await transaction
        .update(filmRolls)
        .set({ ...fields, version: sql`${filmRolls.version} + 1` })
        .where(and(eq(filmRolls.ownerId, ownerId), eq(filmRolls.id, id)));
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
      await transaction
        .update(filmRolls)
        .set({ deletedAt: new Date() })
        .where(and(eq(filmRolls.ownerId, ownerId), eq(filmRolls.id, id)));
    });
    return { id };
  }
}
