import { sql } from 'drizzle-orm';
import {
  check,
  integer,
  jsonb,
  index,
  pgTable,
  text,
  uuid,
} from 'drizzle-orm/pg-core';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';

import {
  FILM_FORMAT_FAMILIES,
  MOTION_PICTURE_FILM_FORMATS,
  STILL_FILM_FORMATS,
} from '@roll-bound/contracts';

import { timestamps } from '#/core/database/timestamps';

function textArray(values: readonly string[]) {
  const literals = values.map((value) => `'${value.replaceAll("'", "''")}'`);
  return sql.raw(`array[${literals.join(', ')}]::text[]`);
}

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
    originalStockId: uuid('original_stock_id').references(
      (): AnyPgColumn => filmStocks.id,
      { onDelete: 'restrict' }
    ),
    filmType: text('film_type'),
    formatFamily: text('format_family').notNull().default('still'),
    boxIsoMin: integer('box_iso_min'),
    boxIsoMax: integer('box_iso_max'),
    boxIsoLabel: text('box_iso_label'),
    formats: text('formats')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    motionPictureFormats: text('motion_picture_formats')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    processRecommendations: jsonb('process_recommendations')
      .$type<{ process: string; recommendedShootingIso: number | null }[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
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
      sql`(${table.boxIsoMin} is null and ${table.boxIsoMax} is null and ${table.boxIsoLabel} is null) or (${table.boxIsoMin} is not null and ${table.boxIsoMax} is not null and ${table.boxIsoLabel} is not null and ${table.boxIsoMin} between 1 and 25600 and ${table.boxIsoMax} between ${table.boxIsoMin} and 25600)`
    ),
    check(
      'film_stocks_original_stock_check',
      sql`${table.originalStockId} is null or ${table.originalStockId} <> ${table.id}`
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
      'film_stocks_format_family_check',
      sql`${table.formatFamily} = any(${textArray(FILM_FORMAT_FAMILIES)}) and ((${table.formatFamily} = 'still' and cardinality(${table.motionPictureFormats}) = 0) or (${table.formatFamily} = 'motionPicture' and cardinality(${table.formats}) = 0))`
    ),
    check(
      'film_stocks_process_recommendations_check',
      sql`jsonb_typeof(${table.processRecommendations}) = 'array'`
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
      sql`${table.formats} <@ ${textArray(STILL_FILM_FORMATS)}`
    ),
    check(
      'film_stocks_motion_picture_formats_check',
      sql`${table.motionPictureFormats} <@ ${textArray(MOTION_PICTURE_FILM_FORMATS)}`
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
