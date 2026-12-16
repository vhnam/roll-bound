import { index, pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

import { timestamps } from '#/core/database/timestamps';
import { scanners } from '#/modules/scanners/scanners.table';

import { labs } from './labs.table';

export const labScanners = pgTable(
  'lab_scanners',
  {
    labId: uuid('lab_id')
      .notNull()
      .references(() => labs.id, { onDelete: 'cascade' }),
    scannerId: uuid('scanner_id')
      .notNull()
      .references(() => scanners.id),
    ...timestamps(),
  },
  (table) => [
    primaryKey({ columns: [table.labId, table.scannerId] }),
    index('lab_scanners_scanner_index').on(table.scannerId),
  ]
);
