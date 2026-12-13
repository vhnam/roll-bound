import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { DrizzleQueryError } from 'drizzle-orm';

import {
  type CreateFilmStock,
  type FilmStock,
  type UpdateFilmStock,
  ERROR_CODES,
} from '@roll-bound/contracts';

import type { Database } from '#/core/database/database.constants';
import { ApiError } from '#/core/http/api-error';

import {
  type FilmStockRow,
  FilmStocksRepository,
  type FilmStockValues,
} from './film-stocks.repository';

const UNIQUE_VIOLATION = '23505';

function toValues({ boxIso, ...fields }: Omit<CreateFilmStock, 'id'>) {
  return {
    ...fields,
    boxIsoMin: boxIso?.min ?? null,
    boxIsoMax: boxIso?.max ?? null,
  } satisfies FilmStockValues;
}

function toResponse(stock: FilmStockRow): FilmStock {
  const { boxIsoMin, boxIsoMax, ...fields } = stock;
  return {
    ...fields,
    boxIso:
      boxIsoMin === null || boxIsoMax === null
        ? null
        : { min: boxIsoMin, max: boxIsoMax },
  } as FilmStock;
}

function asConflict(error: unknown): unknown {
  if (
    error instanceof DrizzleQueryError &&
    (error.cause as { code?: string } | undefined)?.code === UNIQUE_VIOLATION
  ) {
    return new ApiError(
      HttpStatus.CONFLICT,
      ERROR_CODES.ID_IN_USE,
      'A film stock with this ID already exists.'
    );
  }
  return error;
}

function notFound() {
  return new ApiError(
    HttpStatus.NOT_FOUND,
    ERROR_CODES.NOT_FOUND,
    'This film stock was not found.'
  );
}

function staleVersion() {
  return new ApiError(
    HttpStatus.CONFLICT,
    ERROR_CODES.STALE_VERSION,
    'This film stock was changed since you opened it.'
  );
}

@Injectable()
export class FilmStocksService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly stocks: FilmStocksRepository
  ) {}

  async list(ownerId: string): Promise<FilmStock[]> {
    return (await this.stocks.findAll(ownerId)).map(toResponse);
  }

  async findOne(ownerId: string, id: string): Promise<FilmStock> {
    const stock = await this.stocks.findOne(ownerId, id);
    if (!stock) throw notFound();
    return toResponse(stock);
  }

  async create(ownerId: string, { id, ...input }: CreateFilmStock) {
    try {
      await this.db.transaction((transaction) =>
        this.stocks.insertPersonal(transaction, ownerId, id, toValues(input))
      );
    } catch (error) {
      throw asConflict(error);
    }
    return this.findOne(ownerId, id);
  }

  async update(
    ownerId: string,
    id: string,
    { expectedVersion, status, ...input }: UpdateFilmStock
  ) {
    await this.db.transaction(async (transaction) => {
      const current = await this.stocks.lockPersonal(transaction, ownerId, id);
      if (!current) throw notFound();
      if (current.version !== expectedVersion) throw staleVersion();
      await this.stocks.updatePersonal(transaction, ownerId, id, {
        ...toValues(input),
        status,
      });
    });
    return this.findOne(ownerId, id);
  }
}
