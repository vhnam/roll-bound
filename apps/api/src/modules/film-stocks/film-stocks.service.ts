import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';

import {
  type AdminFilmStock,
  type CreateFilmStock,
  type FilmStock,
  type UpdateFilmStock,
} from '@roll-bound/contracts';

import type { Database, Transaction } from '#/core/database/database.constants';
import { isUniqueViolation } from '#/core/database/unique-violation';
import {
  idInUse,
  invalidInput,
  notFound,
  staleVersion,
} from '#/core/http/api-error';

import {
  type FilmStockRow,
  FilmStocksRepository,
  type FilmStockValues,
} from './film-stocks.repository';

function toValues({ boxIso, ...fields }: Omit<CreateFilmStock, 'id'>) {
  return {
    ...fields,
    boxIsoMin: boxIso?.min ?? null,
    boxIsoMax: boxIso?.max ?? null,
    boxIsoLabel: boxIso?.label ?? null,
  } satisfies FilmStockValues;
}

function toResponse(stock: FilmStockRow): FilmStock {
  const { boxIsoMin, boxIsoMax, boxIsoLabel, ...fields } = stock;
  return {
    ...fields,
    boxIso:
      boxIsoMin === null || boxIsoMax === null
        ? null
        : {
            min: boxIsoMin,
            max: boxIsoMax,
            label:
              boxIsoLabel ??
              (boxIsoMin === boxIsoMax
                ? String(boxIsoMin)
                : `${boxIsoMin}-${boxIsoMax}`),
          },
  } as FilmStock;
}

async function validateOriginalStock(
  stocks: FilmStocksRepository,
  ownerId: string | null,
  stockId: string,
  originalStockId: string | null,
  transaction: Transaction
) {
  if (!originalStockId) return;
  if (stockId === originalStockId) {
    throw invalidInput({
      originalStockId: 'A stock cannot be its own original.',
    });
  }
  if (
    !(await stocks.findAccessibleOriginal(
      transaction,
      ownerId,
      originalStockId
    ))
  ) {
    throw notFound('film stock');
  }
  if (
    await stocks.originalChainContains(
      transaction,
      ownerId,
      originalStockId,
      stockId
    )
  ) {
    throw invalidInput({
      originalStockId: 'Choose an original stock without creating a cycle.',
    });
  }
}

const asConflict = (error: unknown) =>
  isUniqueViolation(error) ? idInUse('film stock') : error;

@Injectable()
export class FilmStocksService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly stocks: FilmStocksRepository
  ) {}

  async list(ownerId: string): Promise<FilmStock[]> {
    return (await this.stocks.findAll(ownerId)).map(toResponse);
  }

  async findOne(ownerId: string | null, id: string): Promise<FilmStock> {
    const stock = await this.stocks.findOne(ownerId, id);
    if (!stock) throw notFound('film stock');
    return toResponse(stock);
  }

  async listPublic(): Promise<AdminFilmStock[]> {
    return (await this.stocks.findAllPublic()).map((stock) => ({
      ...toResponse(stock),
      rollCount: stock.rollCount,
    }));
  }

  create(ownerId: string, input: CreateFilmStock) {
    return this.createStock(ownerId, input);
  }

  createPublic(input: CreateFilmStock) {
    return this.createStock(null, input);
  }

  private async createStock(
    ownerId: string | null,
    { id, ...input }: CreateFilmStock
  ) {
    try {
      await this.db.transaction(async (transaction) => {
        if (input.originalStockId)
          await this.stocks.lockOriginalStockLineage(transaction);
        await validateOriginalStock(
          this.stocks,
          ownerId,
          id,
          input.originalStockId,
          transaction
        );
        await this.stocks.insert(transaction, ownerId, id, toValues(input));
      });
    } catch (error) {
      throw asConflict(error);
    }
    return this.findOne(ownerId, id);
  }

  update(ownerId: string, id: string, input: UpdateFilmStock) {
    return this.updateStock(ownerId, id, input);
  }

  updatePublic(id: string, input: UpdateFilmStock) {
    return this.updateStock(null, id, input);
  }

  private async updateStock(
    ownerId: string | null,
    id: string,
    { expectedVersion, status, ...input }: UpdateFilmStock
  ) {
    await this.db.transaction(async (transaction) => {
      if (input.originalStockId)
        await this.stocks.lockOriginalStockLineage(transaction);
      const current = await this.stocks.lock(transaction, ownerId, id);
      if (!current) throw notFound('film stock');
      if (current.version !== expectedVersion) throw staleVersion('film stock');
      await validateOriginalStock(
        this.stocks,
        ownerId,
        id,
        input.originalStockId,
        transaction
      );
      await this.stocks.update(transaction, ownerId, id, {
        ...toValues(input),
        status,
      });
    });
    return this.findOne(ownerId, id);
  }
}
