import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgTable,
  text,
  uuid,
} from 'drizzle-orm/pg-core';

import { SCANNER_STATUSES } from '@roll-bound/contracts';

import { textArray } from '#/core/database/text-array';
import { timestamps } from '#/core/database/timestamps';

export const scanners = pgTable(
  'scanners',
  {
    id: uuid('id').primaryKey(),
    scope: text('scope').notNull(),
    ownerId: text('owner_id'),
    name: text('name').notNull(),
    description: text('description'),
    status: text('status').notNull().default('active'),
    version: integer('version').notNull().default(1),
    ...timestamps(),
  },
  (table) => [
    index('scanners_scope_status_index').on(table.scope, table.status),
    index('scanners_owner_status_index').on(table.ownerId, table.status),
    check(
      'scanners_scope_owner_check',
      sql`(${table.scope} = 'public' and ${table.ownerId} is null) or (${table.scope} = 'personal' and ${table.ownerId} is not null)`
    ),
    check(
      'scanners_text_limits_check',
      sql`btrim(${table.name}) <> '' and char_length(${table.name}) <= 200 and (${table.description} is null or char_length(${table.description}) <= 2000)`
    ),
    check(
      'scanners_status_check',
      sql`${table.status} = any(${textArray(SCANNER_STATUSES)})`
    ),
    check('scanners_version_check', sql`${table.version} >= 1`),
  ]
);
