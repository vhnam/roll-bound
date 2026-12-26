import {
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  uuid,
} from 'drizzle-orm/pg-core';

import type { LabReceipt } from '@roll-bound/contracts';

import { timestamps } from '#/core/database/timestamps';
import { labs } from '#/modules/labs/labs.table';

export const labReceipts = pgTable(
  'lab_receipts',
  {
    ownerId: text('owner_id').notNull(),
    id: uuid('id').notNull(),
    labId: uuid('lab_id').references(() => labs.id),
    date: text('date'),
    orderCode: text('order_code'),
    total: jsonb('total').$type<LabReceipt['total']>().notNull(),
    lines: jsonb('lines').$type<LabReceipt['lines']>().notNull(),
    // No foreign key: a deleted roll stays here and every read filters it out.
    rollIds: uuid('roll_ids').array().notNull(),
    version: integer('version').notNull().default(1),
    ...timestamps(),
  },
  (table) => [primaryKey({ columns: [table.ownerId, table.id] })]
);
