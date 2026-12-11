import { sql } from 'drizzle-orm';
import {
  check,
  integer,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { timestamps } from '#/core/database/timestamps';

// The mount list that administrators maintain and every photographer chooses from.
// Deletion is soft, and only while no camera or lens has the mount.
export const mounts = pgTable(
  'mounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    description: text('description'),
    version: integer('version').notNull().default(1),
    ...timestamps(),
  },
  (table) => [
    // One name per mount, compared in lower case with the whitespace collapsed.
    // A deleted mount's name can be used again.
    uniqueIndex('mounts_name_index')
      .on(sql`lower(regexp_replace(btrim(${table.name}), '\\s+', ' ', 'g'))`)
      .where(sql`${table.deletedAt} is null`),
    check('mounts_version_check', sql`${table.version} >= 1`),
  ]
);
