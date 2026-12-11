// `pnpm user:set-role <email> <role>`: the only way to change an account's role.
import { ROLES } from '@roll-bound/contracts';

import { createPool } from '#/core/database/pool.factory';

const [email, role] = process.argv.slice(2);
if (!email || !ROLES.some((value) => value === role)) {
  console.error(`Usage: user:set-role <email> <${ROLES.join('|')}>`);
  process.exit(1);
}

const pool = createPool();
try {
  const { rowCount } = await pool.query(
    'UPDATE "user" SET role = $1 WHERE email = $2',
    [role, email]
  );
  if (!rowCount) {
    console.error(`No account has the email ${email}.`);
    process.exitCode = 1;
  } else {
    console.log(`${email} is now ${role}.`);
  }
} finally {
  await pool.end();
}
