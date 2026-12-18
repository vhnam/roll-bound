// Fails when a protected server module reaches a browser chunk of a production build.
// Usage: node scripts/check-browser-bundles.mts --app <app dir> --protect <path> [--protect <path>...]
// A path is relative to the app and is a folder (ending in /) or one file.
// Run it from an environment that has the app's variables: the build validates them.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { parseArgs } from 'node:util';

type Module = {
  ident: string;
  path: string;
  dependencies: { sync: string[]; async: string[] };
};
type Output = {
  route: string;
  filename: string;
  modules: string[];
  coverage: string;
};

class IncompleteScan extends Error {}

const { values } = parseArgs({
  options: {
    app: { type: 'string', default: '.' },
    protect: { type: 'string', multiple: true },
  },
});
const appDir = resolve(values.app);

function workspaceRoot(from: string) {
  for (let dir = from; ; dir = dirname(dir)) {
    if (existsSync(join(dir, 'pnpm-workspace.yaml'))) return dir;
    if (dirname(dir) === dir)
      throw new IncompleteScan('No pnpm-workspace.yaml above the app.');
  }
}

function nextBin() {
  const bin = join(appDir, 'node_modules/.bin/next');
  return existsSync(bin)
    ? bin
    : join(workspaceRoot(appDir), 'apps/web/node_modules/.bin/next');
}

// next experimental-analyze builds for production and saves every chunk with its module identities.
function analyze() {
  const env = { ...process.env, NODE_ENV: 'production' };
  const built = spawnSync(nextBin(), ['experimental-analyze', '--output'], {
    cwd: appDir,
    env,
    encoding: 'utf8',
  });
  if (built.status !== 0)
    throw new IncompleteScan(
      `The production build failed.\n${built.stdout}${built.stderr}`
    );
  return spawn(nextBin(), ['experimental-analyze', 'export'], {
    cwd: appDir,
    env,
  });
}

async function scan(protect: string[]) {
  const prefixes = protect.map(
    (path) =>
      `[project]/${relative(workspaceRoot(appDir), resolve(appDir, path))}`
  );
  const isProtected = (path: string) =>
    prefixes.some((prefix) => path.startsWith(prefix));
  const child = analyze();
  let stderr = '';
  child.stderr.on('data', (chunk) => (stderr += chunk));
  const modules: Module[] = [];
  const browser: Output[] = [];
  let routes = 0;
  for await (const line of createInterface({ input: child.stdout })) {
    const record = JSON.parse(line);
    if (record.type === 'meta') routes = record.route_count;
    else if (record.type === 'module') modules.push(record);
    else if (
      record.type === 'output' &&
      record.filename.startsWith('[client-fs]/')
    )
      browser.push(record);
  }
  const code = await new Promise((done) => child.on('close', done));
  if (code !== 0)
    throw new IncompleteScan(`The analyzer export failed.\n${stderr}`);
  if (routes === 0 || browser.length === 0)
    throw new IncompleteScan(
      'The build data has no routes or no browser chunks.'
    );
  const inexact = browser.filter(
    (output) => !['exact', 'not_a_chunk'].includes(output.coverage)
  );
  if (inexact.length > 0)
    throw new IncompleteScan(
      `The module list of ${inexact.length} browser chunks is not exact.`
    );

  const findings = new Map<
    string,
    {
      module: string;
      chunk: string;
      routes: Set<string>;
      importers: Set<string>;
    }
  >();
  // The bundler merges a module that has one importer into it, so the chunk lists only the importer.
  const dependenciesOf = new Map(
    modules.map((module) => [
      module.ident,
      [...module.dependencies.sync, ...module.dependencies.async],
    ])
  );
  for (const output of browser) {
    const reached = output.modules.flatMap((ident) => [
      ident,
      ...(dependenciesOf.get(ident) ?? []),
    ]);
    for (const ident of new Set(
      reached.filter((module) => isProtected(module))
    )) {
      const key = `${ident}\n${output.filename}`;
      const finding = findings.get(key) ?? {
        module: ident,
        chunk: output.filename,
        routes: new Set(),
        importers: new Set(),
      };
      finding.routes.add(output.route);
      findings.set(key, finding);
    }
  }
  const chunkModules = new Set(browser.flatMap((output) => output.modules));
  for (const finding of findings.values()) {
    for (const module of modules) {
      const imports = [
        ...module.dependencies.sync,
        ...module.dependencies.async,
      ].includes(finding.module);
      if (imports && chunkModules.has(module.ident))
        finding.importers.add(module.ident);
    }
  }
  return [...findings.values()];
}

try {
  if (!values.protect?.length)
    throw new IncompleteScan('Pass at least one --protect path.');
  const findings = await scan(values.protect);
  for (const { module, chunk, routes, importers } of findings) {
    console.error(`Protected module in a browser chunk: ${module}`);
    console.error(`  chunk: ${chunk}`);
    console.error(`  routes: ${[...routes].join(', ')}`);
    console.error(`  imported by: ${[...importers].join(', ') || 'unknown'}`);
  }
  if (findings.length > 0) process.exit(1);
  console.log('No protected module reached a browser chunk.');
} catch (error) {
  if (!(error instanceof IncompleteScan)) throw error;
  console.error(`Scan incomplete, so it does not pass: ${error.message}`);
  process.exit(1);
}
