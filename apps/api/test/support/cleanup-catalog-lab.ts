import { z } from 'zod';

import { env } from '#/core/config/env';
import { createPool } from '#/core/database/pool.factory';

const [name] = process.argv.slice(2);
const prefix = 'E2E catalog lab ';

// Public labs have no owner, so deleting the test account does not remove them.
// Limit cleanup to one uniquely named fixture in the isolated e2e database.
if (
  !new URL(env.DATABASE_URL).pathname.endsWith('_e2e') ||
  !name?.startsWith(prefix) ||
  !z.uuid().safeParse(name.slice(prefix.length)).success
) {
  throw new Error('Expected an e2e database and a unique catalog lab name.');
}

const pool = createPool();
try {
  const named = "(SELECT id FROM labs WHERE scope = 'public' AND name = $1)";
  // The test account's rolls and notes may still name the lab.
  await pool.query(
    `UPDATE film_rolls SET development_lab_id = NULL WHERE development_lab_id IN ${named}`,
    [name]
  );
  await pool.query(`DELETE FROM lab_preferences WHERE lab_id IN ${named}`, [
    name,
  ]);
  await pool.query("DELETE FROM labs WHERE scope = 'public' AND name = $1", [
    name,
  ]);
} finally {
  await pool.end();
}
