import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { after, describe, it } from 'node:test';

// Each fixture is a tiny Next app built for real, under apps/web so that it resolves next and react.
// It skips lint on purpose: the protected module has no server-only marker and a harmless value.
const root = resolve(import.meta.dirname, '..');
const webDir = join(root, 'apps/web');
const fixturesDir = join(webDir, '.bundle-fixtures');
mkdirSync(fixturesDir, { recursive: true });
const created: string[] = [];

const secret = `export const secret = 'harmless-marker';\n`;
const helper = `import { secret } from './server/secret.js';\nexport const helper = () => secret;\n`;
const layout = `export default function Layout({ children }) {\n  return <html><body>{children}</body></html>;\n}\n`;
const page = (client: string) =>
  `import Client from './client.js';\nexport default function Page() {\n  return <Client />;\n}\n`.replace(
    './client.js',
    client
  );
const client = (body: string) =>
  `'use client';\n${body}\nexport default function Client() {\n  return <p>x</p>;\n}\n`;

function fixture(files: Record<string, string>) {
  const dir = mkdtempSync(join(fixturesDir, 'f-'));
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

function check(dir: string) {
  const result = spawnSync(
    'node',
    [
      join(root, 'scripts/check-browser-bundles.mts'),
      '--app',
      dir,
      '--protect',
      'src/server/',
    ],
    {
      encoding: 'utf8',
      env: { ...process.env, NODE_ENV: 'production' },
      maxBuffer: 1 << 28,
    }
  );
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

after(() => {
  for (const dir of created) rmSync(dir, { recursive: true, force: true });
});

void describe('check-browser-bundles', () => {
  void it('fails and names the module and route for an unmarked protected module in browser chunks', () => {
    const dir = fixture({
      'src/server/secret.js': secret,
      'src/helper.js': helper,
      'app/layout.js': layout,
      // initial chunk: the route's own client component imports it
      'app/initial/page.js': page('./client.js'),
      'app/initial/client.js': client(
        `import { secret } from '../../src/server/secret.js';\nvoid secret;`
      ),
      // through a shared helper
      'app/helper/page.js': page('./client.js'),
      'app/helper/client.js': client(
        `import { helper } from '../../src/helper.js';\nvoid helper;`
      ),
      // lazy chunk: loaded on demand
      'app/lazy/page.js': page('./client.js'),
      'app/lazy/client.js': client(
        `const load = () => import('../../src/server/secret.js');\nvoid load;`
      ),
    });
    const { status, output } = check(dir);
    assert.notEqual(status, 0, output);
    assert.match(output, /src\/server\/secret\.js/);
    for (const route of ['/initial', '/helper', '/lazy'])
      assert.ok(output.includes(route), `${route}\n${output}`);
  });

  void it('passes when the same module is used only on the server', () => {
    const dir = fixture({
      'src/server/secret.js': secret,
      'app/layout.js': layout,
      'app/page.js': `import { secret } from '../src/server/secret.js';\nexport default function Page() {\n  return <p>{secret}</p>;\n}\n`,
    });
    const { status, output } = check(dir);
    assert.equal(status, 0, output);
  });

  void it('fails when the build data is missing', () => {
    const { status, output } = check(fixture({ 'README.txt': 'no app here' }));
    assert.notEqual(status, 0);
    assert.match(output, /no browser chunks|failed|missing/i);
  });
});
