// `node scripts/with-e2e-db.ts [--create] <command…>`: runs a command against the e2e database,
// the dev database's name plus `_e2e`, so end-to-end tests never write into the dev data.
// With --create, the database is created first when it is missing.
import { spawn } from 'node:child_process';

import pg from 'pg';

process.loadEnvFile('.env');

const args = process.argv.slice(2);
const create = args[0] === '--create';
const command = create ? args.slice(1) : args;
if (command.length === 0) {
  console.error('Usage: with-e2e-db.ts [--create] <command…>');
  process.exit(1);
}

const devUrl = new URL(process.env.DATABASE_URL ?? '');
const devName = devUrl.pathname.slice(1);
if (!devName || devName.endsWith('_e2e')) {
  console.error('DATABASE_URL must name the dev database, not an e2e one.');
  process.exit(1);
}
const e2eName = `${devName}_e2e`;
const e2eUrl = new URL(devUrl);
e2eUrl.pathname = `/${e2eName}`;

if (create) {
  const client = new pg.Client({ connectionString: devUrl.toString() });
  await client.connect();
  try {
    const { rowCount } = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [e2eName]
    );
    if (!rowCount) {
      // An identifier can't be a parameter; the name is the dev name plus a fixed suffix.
      await client.query(`CREATE DATABASE "${e2eName}"`);
      console.log(`Created database ${e2eName}.`);
    }
  } finally {
    await client.end();
  }
}

const [program, ...rest] = command;
const child = spawn(program!, rest, {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: e2eUrl.toString() },
});
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => child.kill(signal));
}
child.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
