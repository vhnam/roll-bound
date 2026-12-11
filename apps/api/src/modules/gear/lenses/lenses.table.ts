import { sql } from 'drizzle-orm';
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

import {
  opticsCheck,
  opticsColumns,
  ownedGearChecks,
  ownedGearColumns,
} from '#/modules/gear/common/gear-columns';
import { mounts } from '#/modules/gear/mounts/mounts.table';

const optics = opticsColumns();

// Standalone lenses only. A camera's built-in lens lives on the camera row.
export const lenses = pgTable(
  'lenses',
  {
    ...ownedGearColumns(),
    // Null means Other.
    mountId: uuid('mount_id').references(() => mounts.id),
    focalMinMm: optics.focalMinMm.notNull(),
    focalMaxMm: optics.focalMaxMm.notNull(),
    maxApertureWide: optics.maxApertureWide.notNull(),
    maxApertureTele: optics.maxApertureTele,
    apertures: optics.apertures.notNull().default(sql`'{}'`),
  },
  (table) => [
    primaryKey({ columns: [table.ownerId, table.id] }),
    ...ownedGearChecks('lenses', table),
    opticsCheck('lenses_optics_check', table),
  ]
);
