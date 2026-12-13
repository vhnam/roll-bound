import { sql } from 'drizzle-orm';
import {
  check,
  integer,
  index,
  pgTable,
  text,
  uuid,
} from 'drizzle-orm/pg-core';

import { timestamps } from '#/core/database/timestamps';

// Public and personal stocks share one record shape. A custom migration adds the
// owner foreign key because Better Auth owns the user table.
export const filmStocks = pgTable(
  'film_stocks',
  {
    id: uuid('id').primaryKey(),
    scope: text('scope').notNull(),
    ownerId: text('owner_id'),
    brand: text('brand').notNull(),
    name: text('name').notNull(),
    manufacturer: text('manufacturer'),
    filmType: text('film_type'),
    boxIsoMin: integer('box_iso_min'),
    boxIsoMax: integer('box_iso_max'),
    formats: text('formats')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    process: text('process'),
    colorBalance: text('color_balance').notNull().default('unspecified'),
    productionStatus: text('production_status').notNull().default('unknown'),
    description: text('description'),
    productWebsite: text('product_website'),
    status: text('status').notNull().default('active'),
    version: integer('version').notNull().default(1),
    ...timestamps(),
  },
  (table) => [
    index('film_stocks_scope_status_index').on(table.scope, table.status),
    index('film_stocks_owner_status_index').on(table.ownerId, table.status),
    check(
      'film_stocks_scope_owner_check',
      sql`(${table.scope} = 'public' and ${table.ownerId} is null) or (${table.scope} = 'personal' and ${table.ownerId} is not null)`
    ),
    check(
      'film_stocks_box_iso_check',
      sql`(${table.boxIsoMin} is null and ${table.boxIsoMax} is null) or (${table.boxIsoMin} is not null and ${table.boxIsoMax} is not null and ${table.boxIsoMin} between 1 and 25600 and ${table.boxIsoMax} between ${table.boxIsoMin} and 25600)`
    ),
    check(
      'film_stocks_scope_value_check',
      sql`${table.scope} in ('public', 'personal')`
    ),
    check(
      'film_stocks_film_type_check',
      sql`${table.filmType} is null or ${table.filmType} in ('colorNegative', 'blackAndWhiteNegative', 'colorReversal', 'blackAndWhiteReversal', 'other')`
    ),
    check(
      'film_stocks_process_check',
      sql`${table.process} is null or ${table.process} in ('C-41', 'E-6', 'ECN-2', 'blackAndWhite', 'other')`
    ),
    check(
      'film_stocks_color_balance_check',
      sql`${table.colorBalance} in ('daylight', 'tungsten', 'unspecified')`
    ),
    check(
      'film_stocks_production_status_check',
      sql`${table.productionStatus} in ('inProduction', 'discontinued', 'unknown')`
    ),
    check(
      'film_stocks_formats_check',
      sql`${table.formats} <@ array['35mm', '120', '110', '127', 'sheet']::text[]`
    ),
    check(
      'film_stocks_text_limits_check',
      sql`btrim(${table.brand}) <> '' and char_length(${table.brand}) <= 200 and btrim(${table.name}) <> '' and char_length(${table.name}) <= 200 and (${table.manufacturer} is null or char_length(${table.manufacturer}) <= 200) and (${table.description} is null or char_length(${table.description}) <= 2000) and (${table.productWebsite} is null or (char_length(${table.productWebsite}) <= 500 and lower(${table.productWebsite}) like 'https://%'))`
    ),
    check(
      'film_stocks_status_check',
      sql`${table.status} in ('active', 'archived')`
    ),
    check('film_stocks_version_check', sql`${table.version} >= 1`),
  ]
);
