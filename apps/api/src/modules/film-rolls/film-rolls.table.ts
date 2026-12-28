import { sql } from 'drizzle-orm';
import {
  boolean,
  foreignKey,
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
import { cameras } from '#/modules/gear/cameras/cameras.table';
import { lenses } from '#/modules/gear/lenses/lenses.table';
import { labs } from '#/modules/labs/labs.table';
import { scanners } from '#/modules/scanners/scanners.table';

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
    developmentLabId: uuid('development_lab_id').references(() => labs.id),
    selfDeveloped: boolean('self_developed').notNull().default(false),
    submissionDate: text('submission_date'),
    pushPull: integer('push_pull').notNull().default(0),
    negativeCode: text('negative_code'),
    processingNotes: text('processing_notes'),
    developedDate: text('developed_date'),
    processingCost: jsonb('processing_cost').$type<{
      amount: string;
      currency: string;
    }>(),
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

export const filmRollSessions = pgTable(
  'film_roll_sessions',
  {
    ownerId: text('owner_id').notNull(),
    id: uuid('id').notNull(),
    rollId: uuid('roll_id').notNull(),
    cameraId: uuid('camera_id').notNull(),
    cameraTitle: text('camera_title').notNull(),
    cameraFormat: text('camera_format').notNull(),
    // Names as recorded: no join, so a rename or a deletion leaves them alone.
    cameraMountName: text('camera_mount_name'),
    lenses: jsonb('lenses')
      .$type<{ id: string; title: string; mountName: string | null }[]>()
      .notNull()
      .default([]),
    // shortcut: the single-lens columns are no longer read or written; drop them in a later release.
    lensId: uuid('lens_id'),
    lensTitle: text('lens_title'),
    lensMountName: text('lens_mount_name'),
    loadedDate: text('loaded_date'),
    unloadedDate: text('unloaded_date'),
    exposedFrames: integer('exposed_frames'),
    shootingNotes: text('shooting_notes'),
    open: boolean('open').notNull(),
    ...timestamps(),
  },
  (table) => [
    primaryKey({ columns: [table.ownerId, table.id] }),
    foreignKey({
      columns: [table.ownerId, table.rollId],
      foreignColumns: [filmRolls.ownerId, filmRolls.id],
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.ownerId, table.cameraId],
      foreignColumns: [cameras.ownerId, cameras.id],
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.ownerId, table.lensId],
      foreignColumns: [lenses.ownerId, lenses.id],
    }).onDelete('cascade'),
    uniqueIndex('film_roll_sessions_roll_unique').on(
      table.ownerId,
      table.rollId
    ),
    uniqueIndex('film_roll_sessions_camera_open_unique')
      .on(table.ownerId, table.cameraId)
      .where(sql`${table.open} and ${table.deletedAt} is null`),
  ]
);

export const filmRollScans = pgTable(
  'film_roll_scans',
  {
    ownerId: text('owner_id').notNull(),
    id: uuid('id').notNull(),
    rollId: uuid('roll_id').notNull(),
    method: text('method').notNull(),
    labId: uuid('lab_id').references(() => labs.id),
    selfScanned: boolean('self_scanned').notNull().default(false),
    scannerId: uuid('scanner_id').references(() => scanners.id),
    scanDate: text('scan_date'),
    cost: jsonb('cost').$type<{ amount: string; currency: string }>(),
    notes: text('notes'),
    ...timestamps(),
  },
  (table) => [
    primaryKey({ columns: [table.ownerId, table.id] }),
    foreignKey({
      columns: [table.ownerId, table.rollId],
      foreignColumns: [filmRolls.ownerId, filmRolls.id],
    }).onDelete('cascade'),
  ]
);
