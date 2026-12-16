import { z } from 'zod';

import { env } from '#/core/config/env';
import { createPool } from '#/core/database/pool.factory';

const [brand] = process.argv.slice(2);
const prefix = 'E2E catalog ';

// Public stocks have no owner, so deleting the test account does not remove them.
// Limit cleanup to one uniquely named fixture in the isolated e2e database.
if (
  !new URL(env.DATABASE_URL).pathname.endsWith('_e2e') ||
  !brand?.startsWith(prefix) ||
  !z.uuid().safeParse(brand.slice(prefix.length)).success
) {
  throw new Error(
    'Expected an e2e database and a unique catalog fixture brand.'
  );
}

const pool = createPool();
try {
  await pool.query(
    "DELETE FROM film_rolls WHERE film_stock_id IN (SELECT id FROM film_stocks WHERE scope = 'public' AND brand = $1)",
    [brand]
  );
  await pool.query(
    "DELETE FROM film_stocks WHERE scope = 'public' AND brand = $1",
    [brand]
  );
} finally {
  await pool.end();
}
