import {
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { timestamps } from '#/core/database/timestamps';
import { filmStocks } from '#/modules/film-stocks/film-stocks.table';

export const filmRolls = pgTable(
  'film_rolls',
  {
    ownerId: text('owner_id').notNull(),
    id: uuid('id').notNull(),
    shortId: text('short_id').notNull(),
    filmStockId: uuid('film_stock_id')
      .notNull()
      .references(() => filmStocks.id),
    format: text('format').notNull(),
    status: text('status').notNull().default('inStock'),
    exposureCapacity: integer('exposure_capacity'),
    notes: text('notes'),
    receivedDate: text('received_date'),
    source: text('source'),
    purchasePrice: jsonb('purchase_price').$type<{
      amount: string;
      currency: string;
    }>(),
    expiryYear: integer('expiry_year'),
    expiryMonth: integer('expiry_month'),
    shootingIso: integer('shooting_iso'),
    process: text('process'),
    version: integer('version').notNull().default(1),
    ...timestamps(),
  },
  (table) => [
    primaryKey({ columns: [table.ownerId, table.id] }),
    uniqueIndex('film_rolls_owner_short_id_unique').on(
      table.ownerId,
      table.shortId
    ),
  ]
);
