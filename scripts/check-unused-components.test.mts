import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
  createFixture,
  fixturesDir,
  run,
  runScript,
  webDir,
} from './check-fixtures.mts';

const component = (name: string) =>
  `'use client';\nexport function ${name}() {\n  return <p>${name}</p>;\n}\n`;
const page = (body: string, jsx: string) =>
  `${body}\nexport default function Page() {\n  return ${jsx};\n}\n`;

const scan = (dir: string) =>
  runScript('check-unused-components.mts', ['--app', dir]);

// Rewrites every built file under .next/<folder> whose path ends in `suffix`.
function tamper(
  dir: string,
  folder: string,
  suffix: string,
  edit: (content: string) => string
) {
  const base = join(dir, '.next', folder);
  for (const path of readdirSync(base, { recursive: true, encoding: 'utf8' }))
    if (path.endsWith(suffix)) {
      const file = join(base, path);
      writeFileSync(file, edit(readFileSync(file, 'utf8')));
    }
}

// One feature with a barrel, plus the files of each case.
function build(files: Record<string, string>) {
  const dir = createFixture('u-', {
    // Without its own, a fixture inherits the web app's `sideEffects` and the barrel is tree-shaken.
    'package.json': '{ "private": true, "type": "module" }\n',
    'app/layout.js': `export default function Layout({ children }) {\n  return <html><body>{children}</body></html>;\n}\n`,
    'feature/index.js': `export { Shown } from './shown.js';\nexport { Extra } from './extra.js';\n`,
    'feature/shown.js': component('Shown'),
    'feature/extra.js': component('Extra'),
    ...files,
  });
  const built = run(join(webDir, 'node_modules/.bin/next'), ['build'], {
    cwd: dir,
  });
  assert.equal(built.status, 0, built.output);
  return dir;
}

const check = (files: Record<string, string>) => scan(build(files));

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

  const shownByPath = {
    'app/page.js': page(
      `import { Shown } from '../feature/shown.js';`,
      '<Shown />'
    ),
  };

  void it('fails on chunks that it cannot read, and passes a runtime chunk', () => {
    const dir = build(shownByPath);
    const chunks = (content: string) =>
      tamper(dir, 'static/chunks', '.js', () => content);

    chunks('globalThis.OTHER_LOADER = [];\n');
    const unknown = scan(dir);
    assert.equal(unknown.status, 1, unknown.output);
    assert.match(unknown.output, /Scan incomplete.*chunk/);

    chunks('globalThis.TURBOPACK.push([void 0, { modules: {} }]);\n');
    const noIds = scan(dir);
    assert.equal(noIds.status, 1, noIds.output);
    assert.match(noIds.output, /Scan incomplete.*chunk/);

    // What the Turbopack runtime pushes: no modules, only what to start.
    chunks(
      'globalThis.TURBOPACK.push([void 0, { otherChunks: [], runtimeModuleIds: [] }]);\n'
    );
    const runtime = scan(dir);
    assert.equal(runtime.status, 0, runtime.output);
  });

  void it('follows only what a barrel with its own declarations uses', () => {
    const { status, output } = check({
      'feature/index.js': `import { Extra } from './extra.js';\nimport { Shown } from './shown.js';\nexport const LIMIT = 1;\nexport { Extra, Shown };\n`,
      'feature/index-types.ts': `import { Other } from './other.js';\nimport { Third } from './third.js';\nexport type Props = string;\nexport { Other, Third };\n`,
      'feature/other.js': component('Other'),
      'feature/third.js': component('Third'),
      'app/one/page.js': page(
        `import { Shown, LIMIT } from '../../feature/index.js';\nimport { Third } from '../../feature/index-types';`,
        '<><Shown key={LIMIT} /><Third /></>'
      ),
    });
    assert.equal(status, 1, output);
    assert.match(output, /feature\/extra\.js/);
    assert.match(output, /feature\/other\.js/);
    assert.doesNotMatch(output, /shown\.js|third\.js/);
  });

  void it('fails when the build lists no entry for a page with components', () => {
    const dir = build(shownByPath);
    tamper(dir, 'server/app', 'page_client-reference-manifest.js', (content) =>
      content.replace(/\/app\/page"/g, '/app/renamed"')
    );
    const { status, output } = scan(dir);
    assert.equal(status, 1, output);
    assert.match(output, /Scan incomplete.*no entry for the page of \//);
  });

  void it('passes a page that renders no client component', () => {
    const { status, output } = check({
      ...shownByPath,
      'app/plain/page.js': page('', '<p>plain</p>'),
    });
    assert.equal(status, 0, output);
  });

  void it('checks the not-found route', () => {
    const { status, output } = check({
      ...shownByPath,
      'app/not-found.js': page(
        `import { Shown } from '../feature/index.js';`,
        '<Shown />'
      ),
    });
    assert.equal(status, 1, output);
    assert.match(output, /\/_not-found\n {2}.*feature\/extra\.js/);
  });

  void it('fails when there is no build', () => {
    const { status, output } = scan(fixturesDir);
    assert.equal(status, 1, output);
    assert.match(output, /next build/);
  });
});
