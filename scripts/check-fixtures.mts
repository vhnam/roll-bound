// The harness of the check tests. Each fixture is a tiny Next app built for real, under apps/web
// so that it resolves next and react.
import { spawnSync, type SpawnSyncOptions } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { after } from 'node:test';

const root = resolve(import.meta.dirname, '..');
export const webDir = join(root, 'apps/web');
export const fixturesDir = join(webDir, '.bundle-fixtures');
mkdirSync(fixturesDir, { recursive: true });
const created: string[] = [];

after(() => {
  for (const dir of created) rmSync(dir, { recursive: true, force: true });
});

export function createFixture(prefix: string, files: Record<string, string>) {
  const dir = mkdtempSync(join(fixturesDir, prefix));
  created.push(dir);
  for (const [path, content] of Object.entries({
    'next.config.mjs': 'export default {};\n',
    ...files,
  })) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}

export function run(
  command: string,
  args: string[],
  options: SpawnSyncOptions = {}
) {
  const result = spawnSync(command, args, {
    ...options,
    env: { ...process.env, NODE_ENV: 'production' },
    encoding: 'utf8',
    maxBuffer: 1 << 28,
  });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

export const runScript = (name: string, args: string[]) =>
  run('node', [join(root, 'scripts', name), ...args]);
