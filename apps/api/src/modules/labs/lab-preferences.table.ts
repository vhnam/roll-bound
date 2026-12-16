import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  uuid,
} from 'drizzle-orm/pg-core';

import { timestamps } from '#/core/database/timestamps';

import { labs } from './labs.table';

// A photographer's own star and notes on a lab, kept apart from the shared lab
// row. A row exists only once its owner saves something; labs are never deleted,
// so the cascade only serves test cleanup. A custom migration adds
// the owner foreign key because Better Auth owns the user table.
export const labPreferences = pgTable(
  'lab_preferences',
  {
    ownerId: text('owner_id').notNull(),
    labId: uuid('lab_id')
      .notNull()
      .references(() => labs.id, { onDelete: 'cascade' }),
    favorite: boolean('favorite').notNull().default(false),
    notes: text('notes'),
    version: integer('version').notNull().default(1),
    ...timestamps(),
  },
  (table) => [
    primaryKey({ columns: [table.ownerId, table.labId] }),
    index('lab_preferences_lab_index').on(table.labId),
    check(
      'lab_preferences_notes_check',
      sql`${table.notes} is null or char_length(${table.notes}) <= 2000`
    ),
    check('lab_preferences_version_check', sql`${table.version} >= 1`),
  ]
);
