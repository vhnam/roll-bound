import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  integer,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { timestamps } from '@/core/database/timestamps';
import { oneOf } from '@/modules/gear/common/gear-columns';
import { MOUNT_FORMATS, MOUNT_STATUSES } from '@/modules/gear/gear.constants';

// Shared by every photographer. Mounts are retired, never deleted.
export const mounts = pgTable(
  'mounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    description: text('description'),
    formats: text('formats', { enum: MOUNT_FORMATS }).array().notNull(),
    position: integer('position').notNull(),
    status: text('status', { enum: MOUNT_STATUSES })
      .notNull()
      .default('active'),
    version: integer('version').notNull().default(1),
    ...timestamps(),
  },
  (table) => [
    check(
      'mounts_formats_check',
      sql`cardinality(${table.formats}) > 0
        and ${table.formats} <@ array[${sql.raw(MOUNT_FORMATS.map((format) => `'${format}'`).join(', '))}]::text[]`
    ),
    check('mounts_position_check', sql`${table.position} >= 0`),
    check('mounts_status_check', oneOf(table.status, MOUNT_STATUSES)),
    check('mounts_version_check', sql`${table.version} >= 1`),
  ]
);

// A mount's primary name and its aliases. The normalized name (lower case, whitespace
// collapsed) is unique among names that aren't deleted, so one name can't belong to
// two mounts, and a deleted name can be used again.
export const mountNames = pgTable(
  'mount_names',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    normalizedName: text('normalized_name').notNull(),
    displayName: text('display_name').notNull(),
    mountId: uuid('mount_id')
      .notNull()
      .references(() => mounts.id),
    isPrimary: boolean('is_primary').notNull().default(false),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex('mount_names_normalized_name_index')
      .on(table.normalizedName)
      .where(sql`${table.deletedAt} is null`),
    check(
      'mount_names_normalized_check',
      sql`${table.normalizedName} = lower(regexp_replace(btrim(${table.displayName}), '\\s+', ' ', 'g'))`
    ),
    uniqueIndex('mount_names_one_primary_index')
      .on(table.mountId)
      .where(sql`${table.isPrimary} and ${table.deletedAt} is null`),
  ]
);
