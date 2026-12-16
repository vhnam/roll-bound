import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgTable,
  text,
  uuid,
} from 'drizzle-orm/pg-core';

import {
  COUNTRY_CODES,
  FILM_PROCESSES,
  LAB_OPERATING_STATUSES,
  LAB_SERVICE_ANSWERS,
  LAB_SOCIAL_LINKS_MAX,
  LAB_STATUSES,
  STILL_FILM_FORMATS,
} from '@roll-bound/contracts';

import { textArray } from '#/core/database/text-array';
import { timestamps } from '#/core/database/timestamps';

// Public and personal labs share one record shape, as film stocks do. A custom
// migration adds the owner foreign key because Better Auth owns the user table.
// Film formats and development processes are null when not recorded.
export const labs = pgTable(
  'labs',
  {
    id: uuid('id').primaryKey(),
    scope: text('scope').notNull(),
    ownerId: text('owner_id'),
    name: text('name').notNull(),
    description: text('description'),
    address: text('address'),
    city: text('city'),
    country: text('country'),
    website: text('website'),
    email: text('email'),
    phone: text('phone'),
    socialLinks: text('social_links')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    operatingStatus: text('operating_status').notNull().default('unknown'),
    filmFormats: text('film_formats').array(),
    developmentProcesses: text('development_processes').array(),
    pushPull: text('push_pull').notNull().default('unknown'),
    scanning: text('scanning').notNull().default('unknown'),
    additionalServices: text('additional_services'),
    serviceNotes: text('service_notes'),
    // A composite foreign key to lab_scanners is added in a custom migration.
    defaultScannerId: uuid('default_scanner_id'),
    status: text('status').notNull().default('active'),
    version: integer('version').notNull().default(1),
    ...timestamps(),
  },
  (table) => [
    index('labs_scope_status_index').on(table.scope, table.status),
    index('labs_owner_status_index').on(table.ownerId, table.status),
    check(
      'labs_scope_owner_check',
      sql`(${table.scope} = 'public' and ${table.ownerId} is null) or (${table.scope} = 'personal' and ${table.ownerId} is not null)`
    ),
    check(
      'labs_scope_value_check',
      sql`${table.scope} in ('public', 'personal')`
    ),
    check(
      'labs_country_check',
      sql`${table.country} is null or ${table.country} = any(${textArray(COUNTRY_CODES)})`
    ),
    check(
      'labs_operating_status_check',
      sql`${table.operatingStatus} = any(${textArray(LAB_OPERATING_STATUSES)})`
    ),
    check(
      'labs_services_check',
      sql`${table.pushPull} = any(${textArray(LAB_SERVICE_ANSWERS)}) and ${table.scanning} = any(${textArray(LAB_SERVICE_ANSWERS)})`
    ),
    check(
      'labs_film_formats_check',
      sql`${table.filmFormats} is null or (cardinality(${table.filmFormats}) > 0 and ${table.filmFormats} <@ ${textArray(STILL_FILM_FORMATS)})`
    ),
    check(
      'labs_development_processes_check',
      sql`${table.developmentProcesses} is null or (cardinality(${table.developmentProcesses}) > 0 and ${table.developmentProcesses} <@ ${textArray(FILM_PROCESSES)})`
    ),
    // A CHECK cannot unnest, so each link is matched in the newline-joined list:
    // every line starts with https:// and none is longer than 500 characters
    // (written as 250 + 251, as Postgres caps a regex count at 255).
    check(
      'labs_social_links_check',
      sql`cardinality(${table.socialLinks}) = 0 or (cardinality(${table.socialLinks}) <= ${sql.raw(String(LAB_SOCIAL_LINKS_MAX))} and array_position(${table.socialLinks}, null) is null and (E'\\n' || array_to_string(${table.socialLinks}, E'\\n')) !~* E'\\n(?!https://)' and array_to_string(${table.socialLinks}, E'\\n') !~ E'[^\\n]{250}[^\\n]{251}')`
    ),
    check(
      'labs_text_limits_check',
      sql`btrim(${table.name}) <> '' and char_length(${table.name}) <= 200 and (${table.description} is null or char_length(${table.description}) <= 2000) and (${table.address} is null or char_length(${table.address}) <= 500) and (${table.city} is null or char_length(${table.city}) <= 200) and (${table.phone} is null or char_length(${table.phone}) <= 50) and (${table.additionalServices} is null or char_length(${table.additionalServices}) <= 500) and (${table.serviceNotes} is null or char_length(${table.serviceNotes}) <= 1000)`
    ),
    check(
      'labs_website_check',
      sql`${table.website} is null or (char_length(${table.website}) <= 500 and lower(${table.website}) like 'https://%')`
    ),
    check(
      'labs_email_check',
      sql`${table.email} is null or (char_length(${table.email}) <= 254 and ${table.email} like '%_@_%')`
    ),
    check(
      'labs_status_check',
      sql`${table.status} = any(${textArray(LAB_STATUSES)})`
    ),
    check('labs_version_check', sql`${table.version} >= 1`),
  ]
);
