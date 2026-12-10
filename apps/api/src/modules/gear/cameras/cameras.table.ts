import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  pgTable,
  primaryKey,
  text,
  uuid,
} from 'drizzle-orm/pg-core';

import {
  oneOf,
  opticsCheck,
  opticsColumns,
  ownedGearChecks,
  ownedGearColumns,
} from '@/modules/gear/common/gear-columns';
import { FILM_FORMATS, LENS_TYPES } from '@/modules/gear/gear.constants';
import { mounts } from '@/modules/gear/mounts/mounts.table';

const builtInLens = opticsColumns('built_in_');

export const cameras = pgTable(
  'cameras',
  {
    ...ownedGearColumns(),
    format: text('format', { enum: FILM_FORMATS }).notNull(),
    lensType: text('lens_type', { enum: LENS_TYPES }).notNull(),
    // Interchangeable only. Null means Other.
    mountId: uuid('mount_id').references(() => mounts.id),
    // The built-in lens, stored on the camera; all null on an interchangeable body.
    builtInLensName: text('built_in_lens_name'),
    builtInFocalMinMm: builtInLens.focalMinMm,
    builtInFocalMaxMm: builtInLens.focalMaxMm,
    builtInMaxApertureWide: builtInLens.maxApertureWide,
    builtInMaxApertureTele: builtInLens.maxApertureTele,
    builtInApertures: builtInLens.apertures,
    builtInSerialNumber: text('built_in_serial_number'),
    // Reduced fractions of a second, such as "1/125" and "2/1", longest first.
    shutterSpeeds: text('shutter_speeds')
      .array()
      .notNull()
      .default(sql`'{}'`),
    hasBulb: boolean('has_bulb').notNull().default(false),
    hasTime: boolean('has_time').notNull().default(false),
  },
  (table) => [
    primaryKey({ columns: [table.ownerId, table.id] }),
    ...ownedGearChecks('cameras', table),
    check('cameras_format_check', oneOf(table.format, FILM_FORMATS)),
    check(
      'cameras_lens_type_check',
      sql`(${table.lensType} = 'fixed'
          and ${table.mountId} is null
          and ${table.builtInLensName} is not null
          and ${table.builtInFocalMinMm} is not null
          and ${table.builtInFocalMaxMm} is not null
          and ${table.builtInMaxApertureWide} is not null
          and ${table.builtInApertures} is not null)
        or (${table.lensType} = 'interchangeable'
          and ${table.builtInLensName} is null
          and ${table.builtInFocalMinMm} is null
          and ${table.builtInFocalMaxMm} is null
          and ${table.builtInMaxApertureWide} is null
          and ${table.builtInMaxApertureTele} is null
          and ${table.builtInApertures} is null
          and ${table.builtInSerialNumber} is null)`
    ),
    opticsCheck('cameras_built_in_optics_check', {
      focalMinMm: table.builtInFocalMinMm,
      focalMaxMm: table.builtInFocalMaxMm,
      maxApertureWide: table.builtInMaxApertureWide,
      maxApertureTele: table.builtInMaxApertureTele,
      apertures: table.builtInApertures,
    }),
  ]
);
