import { SQL, sql } from 'drizzle-orm';
import {
  AnyPgColumn,
  boolean,
  check,
  date,
  doublePrecision,
  integer,
  numeric,
  text,
  uuid,
} from 'drizzle-orm/pg-core';

import { timestamps } from '@/core/database/timestamps';
import { CONDITIONS, OWNERSHIPS } from '@/modules/gear/gear.constants';

// A CHECK constraint is DDL and can't take parameters, so the values are inlined.
// They come from the constants in this module, never from input.
export function oneOf(column: AnyPgColumn, values: readonly string[]): SQL {
  return sql`${column} in (${sql.raw(values.map((value) => `'${value}'`).join(', '))})`;
}

// Columns a personal camera and a personal lens share. Each call returns new builders.
export function ownedGearColumns() {
  return {
    // Better Auth's user.id; the foreign key is in the owner-foreign-keys migration,
    // because Drizzle doesn't manage Better Auth's tables.
    ownerId: text('owner_id').notNull(),
    // Client-generated, kept across retries of one create.
    id: uuid('id').notNull(),
    brand: text('brand').notNull(),
    model: text('model').notNull(),
    nickname: text('nickname'),
    serialNumber: text('serial_number'),
    ownership: text('ownership', { enum: OWNERSHIPS })
      .notNull()
      .default('owned'),
    favourite: boolean('favourite').notNull().default(false),
    purchaseDate: date('purchase_date', { mode: 'string' }),
    // numeric reaches JavaScript as a string, which keeps the decimal exact.
    purchasePriceAmount: numeric('purchase_price_amount'),
    purchasePriceCurrency: text('purchase_price_currency'),
    condition: text('condition', { enum: CONDITIONS }),
    notes: text('notes'),
    // Set at the first roll capture and never cleared: gear used on a roll can't be deleted.
    everUsedOnRoll: boolean('ever_used_on_roll').notNull().default(false),
    version: integer('version').notNull().default(1),
    ...timestamps(),
  };
}

type OwnedGearTable = {
  [Key in keyof ReturnType<typeof ownedGearColumns>]: AnyPgColumn;
};

export function ownedGearChecks(name: string, table: OwnedGearTable) {
  return [
    check(`${name}_ownership_check`, oneOf(table.ownership, OWNERSHIPS)),
    check(
      `${name}_condition_check`,
      sql`${table.condition} is null or ${oneOf(table.condition, CONDITIONS)}`
    ),
    check(
      `${name}_purchase_price_check`,
      // "is not null" on both: a comparison with null is null, and a CHECK passes on null.
      sql`(${table.purchasePriceAmount} is null and ${table.purchasePriceCurrency} is null)
        or (${table.purchasePriceAmount} is not null and ${table.purchasePriceCurrency} is not null
          and ${table.purchasePriceAmount} >= 0 and ${table.purchasePriceCurrency} ~ '^[A-Z]{3}$')`
    ),
    check(`${name}_version_check`, sql`${table.version} >= 1`),
  ];
}

// Optics of a standalone lens, or of a camera's built-in lens with the prefix "built_in_".
export function opticsColumns(prefix = '') {
  return {
    focalMinMm: doublePrecision(`${prefix}focal_min_mm`),
    focalMaxMm: doublePrecision(`${prefix}focal_max_mm`),
    maxApertureWide: doublePrecision(`${prefix}max_aperture_wide`),
    // Null: one stated maximum aperture. Set: the long end of a variable-aperture zoom.
    maxApertureTele: doublePrecision(`${prefix}max_aperture_tele`),
    apertures: doublePrecision(`${prefix}apertures`).array(),
  };
}

type OpticsTable = {
  [Key in keyof ReturnType<typeof opticsColumns>]: AnyPgColumn;
};

// Holds when the optics are set; whether they must be set is up to each table.
export function opticsCheck(name: string, table: OpticsTable) {
  return check(
    name,
    sql`${table.focalMinMm} is null or (
      ${table.focalMinMm} > 0
      and ${table.focalMaxMm} >= ${table.focalMinMm}
      and ${table.maxApertureWide} > 0
      and (${table.maxApertureTele} is null
        or (${table.maxApertureTele} > 0 and ${table.focalMaxMm} > ${table.focalMinMm}))
    )`
  );
}
