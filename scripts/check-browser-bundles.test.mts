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
// The value is rendered, so the bundler cannot drop the import as unused.
const client = (body: string, value: string) =>
  `'use client';\n${body}\nexport default function Client() {\n  return <p>{${value}}</p>;\n}\n`;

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

// A protected module in a browser chunk fails the check whichever kind of chunk holds it.
function assertLeak(files: Record<string, string>, route: string) {
  const { status, output } = check(
    fixture({
      'src/server/secret.js': secret,
      'app/layout.js': layout,
      ...files,
    })
  );
  assert.notEqual(status, 0, output);
  assert.match(output, /src\/server\/secret\.js/);
  assert.ok(output.includes(route), `${route}\n${output}`);
}

void describe('check-browser-bundles', () => {
  void it('fails for a protected module in an initial chunk', () => {
    assertLeak(
      {
        'app/page.js': page('./client.js'),
        'app/client.js': client(
          `import { secret } from '../src/server/secret.js';`,
          'secret'
        ),
      },
      '/'
    );
  });

  void it('fails for a protected module in a chunk shared by two routes', () => {
    const useHelper = client(
      `import { helper } from '../../src/helper.js';`,
      'helper()'
    );
    assertLeak(
      {
        'src/helper.js': helper,
        'app/one/page.js': page('./client.js'),
        'app/one/client.js': useHelper,
        'app/two/page.js': page('./client.js'),
        'app/two/client.js': useHelper,
      },
      '/one'
    );
  });

  void it('fails for a protected module in a lazy chunk', () => {
    assertLeak(
      {
        'app/page.js': page('./client.js'),
        'app/client.js': client(
          `const load = () => import('../src/server/secret.js');`,
          'String(load)'
        ),
      },
      '/'
    );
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
