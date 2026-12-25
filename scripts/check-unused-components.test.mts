import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { after, describe, it } from 'node:test';

// Each fixture is a tiny Next app built for real, under apps/web so that it resolves next and react.
const root = resolve(import.meta.dirname, '..');
const webDir = join(root, 'apps/web');
const fixturesDir = join(webDir, '.bundle-fixtures');
mkdirSync(fixturesDir, { recursive: true });
const created: string[] = [];

const component = (name: string) =>
  `'use client';\nexport function ${name}() {\n  return <p>${name}</p>;\n}\n`;
const page = (body: string, jsx: string) =>
  `${body}\nexport default function Page() {\n  return ${jsx};\n}\n`;

// One feature with a barrel, plus the files of each case.
function check(files: Record<string, string>) {
  const dir = mkdtempSync(join(fixturesDir, 'u-'));
  created.push(dir);
  for (const [path, content] of Object.entries({
    'next.config.mjs': 'export default {};\n',
    // Without its own, a fixture inherits the web app's `sideEffects` and the barrel is tree-shaken.
    'package.json': '{ "private": true, "type": "module" }\n',
    'app/layout.js': `export default function Layout({ children }) {\n  return <html><body>{children}</body></html>;\n}\n`,
    'feature/index.js': `export { Shown } from './shown.js';\nexport { Extra } from './extra.js';\n`,
    'feature/shown.js': component('Shown'),
    'feature/extra.js': component('Extra'),
    ...files,
  })) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  const env = { ...process.env, NODE_ENV: 'production' as const };
  const options = { cwd: dir, env, encoding: 'utf8' as const };
  const built = spawnSync(
    join(webDir, 'node_modules/.bin/next'),
    ['build'],
    options
  );
  assert.equal(built.status, 0, `${built.stdout}${built.stderr}`);
  const result = spawnSync(
    'node',
    [join(root, 'scripts/check-unused-components.mts'), '--app', dir],
    options
  );
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

after(() => {
  for (const dir of created) rmSync(dir, { recursive: true, force: true });
});

void describe('check-unused-components', () => {
  void it('names the route and the component a barrel import drags along', () => {
    const { status, output } = check({
      'app/one/page.js': page(
        `import { Shown } from '../../feature/index.js';`,
        '<Shown />'
      ),
    });
    assert.equal(status, 1, output);
    assert.match(output, /\/one\n {2}.*feature\/extra\.js/);
    assert.doesNotMatch(output, /shown\.js/);
  });

  void it('passes when the route imports by path', () => {
    const { status, output } = check({
      'app/page.js': page(
        `import { Shown } from '../feature/shown.js';`,
        '<Shown />'
      ),
    });
    assert.equal(status, 0, output);
  });

  void it('allows what a rendered client component imports', () => {
    const { status, output } = check({
      'feature/wrapper.js': `'use client';\nimport { Extra } from './index.js';\nexport function Wrapper() {\n  return <Extra />;\n}\n`,
      'app/page.js': page(
        `import { Wrapper } from '../feature/wrapper.js';\nimport { Extra } from '../feature/extra.js';`,
        '<><Wrapper /><Extra /></>'
      ),
    });
    assert.equal(status, 0, output);
  });

  void it('fails when there is no build', () => {
    const result = spawnSync(
      'node',
      [join(root, 'scripts/check-unused-components.mts'), '--app', fixturesDir],
      { encoding: 'utf8' }
    );
    assert.equal(result.status, 1);
    assert.match(result.stderr, /next build/);
  });
});
