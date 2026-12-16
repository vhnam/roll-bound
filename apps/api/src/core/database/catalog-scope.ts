import { and, eq, isNull, or } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';

// A catalog table holds public rows (no owner) and each account's personal rows.
// An ownerId of null means the admin catalog: public rows only.
type CatalogTable = { scope: PgColumn; ownerId: PgColumn };

// Rows a caller may open by ID: every public row, archived too, and its own personal rows.
export function visibleScope(table: CatalogTable, ownerId: string | null) {
  return or(
    eq(table.scope, 'public'),
    ownerId === null
      ? undefined
      : and(eq(table.scope, 'personal'), eq(table.ownerId, ownerId))
  );
}

// Rows a caller lists: active public rows and all of its own personal rows.
export function listScope(
  table: CatalogTable & { status: PgColumn; deletedAt: PgColumn },
  ownerId: string
) {
  return and(
    isNull(table.deletedAt),
    or(
      and(eq(table.scope, 'public'), eq(table.status, 'active')),
      and(eq(table.scope, 'personal'), eq(table.ownerId, ownerId))
    )
  );
}

// Rows a caller may change: public rows for the admin, its own personal rows otherwise.
// Another account's row, or a public ID on a personal route, matches nothing (404).
export function writableScope(table: CatalogTable, ownerId: string | null) {
  return ownerId === null
    ? eq(table.scope, 'public')
    : and(eq(table.scope, 'personal'), eq(table.ownerId, ownerId));
}
