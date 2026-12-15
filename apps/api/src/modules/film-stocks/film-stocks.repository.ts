import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, isNull, or, type SQL, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

import type {
  Database,
  Executor,
  Transaction,
} from '#/core/database/database.constants';
import { filmRolls } from '#/modules/film-rolls/film-rolls.table';

import { filmStocks } from './film-stocks.table';

const originalStocks = alias(filmStocks, 'original_stock');

const stockColumns = {
  id: filmStocks.id,
  scope: filmStocks.scope,
  status: filmStocks.status,
  version: filmStocks.version,
  brand: filmStocks.brand,
  name: filmStocks.name,
  manufacturer: filmStocks.manufacturer,
  originalStockId: filmStocks.originalStockId,
  filmType: filmStocks.filmType,
  formatFamily: filmStocks.formatFamily,
  boxIsoMin: filmStocks.boxIsoMin,
  boxIsoMax: filmStocks.boxIsoMax,
  boxIsoLabel: filmStocks.boxIsoLabel,
  formats: filmStocks.formats,
  motionPictureFormats: filmStocks.motionPictureFormats,
  processRecommendations: filmStocks.processRecommendations,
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

  private selectStocks(ownerId: string | null, executor: Executor = this.db) {
    return this.selectStocksWith(ownerId, {}, executor);
  }

  private selectStocksWith<Extra extends Record<string, SQL<number>>>(
    ownerId: string | null,
    extra: Extra,
    executor: Executor = this.db
  ) {
    return executor
      .select({
        ...stockColumns,
        ...extra,
        originalStock: {
          id: originalStocks.id,
          brand: originalStocks.brand,
          name: originalStocks.name,
        },
      })
      .from(filmStocks)
      .leftJoin(
        originalStocks,
        and(
          eq(originalStocks.id, filmStocks.originalStockId),
          isNull(originalStocks.deletedAt),
          this.accessibleScope(ownerId, originalStocks)
        )
      );
  }

  private accessibleScope(
    ownerId: string | null,
    table:
      | Pick<typeof filmStocks, 'scope' | 'ownerId'>
      | Pick<typeof originalStocks, 'scope' | 'ownerId'> = filmStocks
  ) {
    return or(
      eq(table.scope, 'public'),
      ownerId === null
        ? undefined
        : and(eq(table.scope, 'personal'), eq(table.ownerId, ownerId))
    );
  }

  findAll(ownerId: string) {
    return this.selectStocks(ownerId)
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

  findAllPublic() {
    // Counts live rolls of every account; the only cross-account value, for admins.
    const rollCount = sql<number>`(
      select count(*)::int from ${filmRolls}
      where ${filmRolls.filmStockId} = ${filmStocks.id} and ${filmRolls.deletedAt} is null
    )`;
    return this.selectStocksWith(null, { rollCount })
      .where(and(isNull(filmStocks.deletedAt), eq(filmStocks.scope, 'public')))
      .orderBy(
        asc(sql`lower(${filmStocks.brand})`),
        asc(sql`lower(${filmStocks.name})`),
        asc(filmStocks.id)
      );
  }

  async findOne(
    ownerId: string | null,
    id: string,
    executor: Executor = this.db
  ) {
    const [stock] = await this.selectStocks(ownerId, executor).where(
      and(
        eq(filmStocks.id, id),
        isNull(filmStocks.deletedAt),
        this.accessibleScope(ownerId)
      )
    );
    return stock;
  }

  async findAccessibleOriginal(
    executor: Transaction,
    ownerId: string | null,
    id: string
  ) {
    const [stock] = await executor
      .select({ id: filmStocks.id })
      .from(filmStocks)
      .where(
        and(
          eq(filmStocks.id, id),
          isNull(filmStocks.deletedAt),
          this.accessibleScope(ownerId)
        )
      );
    return stock;
  }

  async lockOriginalStockLineage(executor: Transaction) {
    // Serialize changes that add lineage edges so concurrent writes cannot form a cycle.
    await executor.execute(
      sql`select pg_advisory_xact_lock(hashtextextended('roll-bound:film-stock-lineage', 0))`
    );
  }

  async originalChainContains(
    executor: Transaction,
    ownerId: string | null,
    originalStockId: string,
    stockId: string
  ) {
    const result = await executor.execute<{ cycle: boolean }>(sql`
      with recursive original_chain as (
        select id, original_stock_id
        from film_stocks
        where id = ${originalStockId}
          and deleted_at is null
          and (scope = 'public' or (scope = 'personal' and owner_id = ${ownerId}))
        union
        select source.id, source.original_stock_id
        from film_stocks as source
        inner join original_chain on source.id = original_chain.original_stock_id
        where source.deleted_at is null
          and (source.scope = 'public' or (source.scope = 'personal' and source.owner_id = ${ownerId}))
      )
      select exists(select 1 from original_chain where id = ${stockId}) as cycle
    `);
    return result.rows[0]?.cycle ?? false;
  }

  private writableScope(ownerId: string | null) {
    return ownerId === null
      ? eq(filmStocks.scope, 'public')
      : and(eq(filmStocks.scope, 'personal'), eq(filmStocks.ownerId, ownerId));
  }

  async lock(executor: Transaction, ownerId: string | null, id: string) {
    const [stock] = await executor
      .select({ version: filmStocks.version })
      .from(filmStocks)
      .where(
        and(
          eq(filmStocks.id, id),
          this.writableScope(ownerId),
          isNull(filmStocks.deletedAt)
        )
      )
      .for('update');
    return stock;
  }

  async insert(
    executor: Transaction,
    ownerId: string | null,
    id: string,
    values: FilmStockValues
  ) {
    await executor.insert(filmStocks).values({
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
    values: FilmStockValues & { status: string }
  ) {
    await executor
      .update(filmStocks)
      .set({ ...values, version: sql`${filmStocks.version} + 1` })
      .where(
        and(
          eq(filmStocks.id, id),
          this.writableScope(ownerId),
          isNull(filmStocks.deletedAt)
        )
      );
  }
}
