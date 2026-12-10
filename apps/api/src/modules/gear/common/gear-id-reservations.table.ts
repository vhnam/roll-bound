import { pgTable, primaryKey, text, uuid, check } from 'drizzle-orm/pg-core';

import { createdAt } from '@/core/database/timestamps';
import { oneOf } from '@/modules/gear/common/gear-columns';
import { GEAR_COLLECTIONS } from '@/modules/gear/gear.constants';

// Inserted in the same transaction as the item and kept after it is deleted, so a
// retried create of a deleted item fails on this key instead of restoring it.
export const gearIdReservations = pgTable(
  'gear_id_reservations',
  {
    ownerId: text('owner_id').notNull(),
    collection: text('collection', { enum: GEAR_COLLECTIONS }).notNull(),
    itemId: uuid('item_id').notNull(),
    // Never updated, so it has no updated_at.
    createdAt: createdAt(),
  },
  (table) => [
    primaryKey({ columns: [table.ownerId, table.collection, table.itemId] }),
    check(
      'gear_id_reservations_collection_check',
      oneOf(table.collection, GEAR_COLLECTIONS)
    ),
  ]
);
