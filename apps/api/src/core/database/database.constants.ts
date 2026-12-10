import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';

export const PG_POOL = Symbol('PG_POOL');

// The type of the database that @InjectDrizzle() injects.
export type Database = NodePgDatabase & { $client: Pool };

// The client inside db.transaction(); repositories take either so a service can
// run several of their queries in one transaction.
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
export type Executor = Database | Transaction;
