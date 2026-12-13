import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, isNull, or, sql } from 'drizzle-orm';

import type {
  Database,
  Executor,
  Transaction,
} from '#/core/database/database.constants';

import { filmStocks } from './film-stocks.table';

const stockColumns = {
  id: filmStocks.id,
  scope: filmStocks.scope,
  status: filmStocks.status,
  version: filmStocks.version,
  brand: filmStocks.brand,
  name: filmStocks.name,
  manufacturer: filmStocks.manufacturer,
  filmType: filmStocks.filmType,
  boxIsoMin: filmStocks.boxIsoMin,
  boxIsoMax: filmStocks.boxIsoMax,
  formats: filmStocks.formats,
  process: filmStocks.process,
  colorBalance: filmStocks.colorBalance,
  productionStatus: filmStocks.productionStatus,
  description: filmStocks.description,
  productWebsite: filmStocks.productWebsite,
};

export type FilmStockRow = Awaited<
  ReturnType<FilmStocksRepository['findAll']>
>[number];
export type FilmStockValues = Omit<
  typeof filmStocks.$inferInsert,
  | 'id'
  | 'scope'
  | 'ownerId'
  | 'version'
  | 'createdAt'
  | 'updatedAt'
  | 'deletedAt'
>;

@Injectable()
export class FilmStocksRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  findAll(ownerId: string) {
    return this.db
      .select(stockColumns)
      .from(filmStocks)
      .where(
        and(
          isNull(filmStocks.deletedAt),
          or(
            and(
              eq(filmStocks.scope, 'public'),
              eq(filmStocks.status, 'active')
            ),
            and(
              eq(filmStocks.scope, 'personal'),
              eq(filmStocks.ownerId, ownerId)
            )
          )
        )
      )
      .orderBy(
        asc(sql`lower(${filmStocks.brand})`),
        asc(sql`lower(${filmStocks.name})`),
        asc(filmStocks.id)
      );
  }

  async findOne(ownerId: string, id: string, executor: Executor = this.db) {
    const [stock] = await executor
      .select(stockColumns)
      .from(filmStocks)
      .where(
        and(
          eq(filmStocks.id, id),
          isNull(filmStocks.deletedAt),
          or(
            eq(filmStocks.scope, 'public'),
            and(
              eq(filmStocks.scope, 'personal'),
              eq(filmStocks.ownerId, ownerId)
            )
          )
        )
      );
    return stock;
  }

  async lockPersonal(executor: Transaction, ownerId: string, id: string) {
    const [stock] = await executor
      .select({ version: filmStocks.version })
      .from(filmStocks)
      .where(
        and(
          eq(filmStocks.id, id),
          eq(filmStocks.scope, 'personal'),
          eq(filmStocks.ownerId, ownerId),
          isNull(filmStocks.deletedAt)
        )
      )
      .for('update');
    return stock;
  }

  async insertPersonal(
    executor: Transaction,
    ownerId: string,
    id: string,
    values: FilmStockValues
  ) {
    await executor.insert(filmStocks).values({
      ...values,
      id,
      scope: 'personal',
      ownerId,
    });
  }

  async updatePersonal(
    executor: Transaction,
    ownerId: string,
    id: string,
    values: FilmStockValues & { status: string }
  ) {
    await executor
      .update(filmStocks)
      .set({ ...values, version: sql`${filmStocks.version} + 1` })
      .where(
        and(
          eq(filmStocks.id, id),
          eq(filmStocks.scope, 'personal'),
          eq(filmStocks.ownerId, ownerId),
          isNull(filmStocks.deletedAt)
        )
      );
  }
}
