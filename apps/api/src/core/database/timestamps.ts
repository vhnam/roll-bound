import { sql } from 'drizzle-orm';
import { timestamp } from 'drizzle-orm/pg-core';

export function createdAt() {
  return timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
}

// Set by Drizzle on every update it runs. A migration that updates rows by SQL
// must set updated_at itself.
export function updatedAt() {
  return timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => sql`now()`);
}

// Soft delete: a set deleted_at hides the row from every read, lock and update.
export function deletedAt() {
  return timestamp('deleted_at', { withTimezone: true });
}

export function timestamps() {
  return {
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: deletedAt(),
  };
}
