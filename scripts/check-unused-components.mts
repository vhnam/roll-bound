// Fails when a route of a finished `next build` ships a client component that it does not render.
// Usage: node scripts/check-unused-components.mts [--app <app dir>]
// It reads the build in <app>/.next, so build first: a stale build gives stale answers.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { runInNewContext } from 'node:vm';

import ts from 'typescript';

type ClientReferences = {
  clientModules: Record<string, { id: number | string }>;
  entryJSFiles: Record<string, string[]>;
};

class IncompleteScan extends Error {}

const { values } = parseArgs({
  options: { app: { type: 'string', default: '.' } },
});
const appDir = resolve(values.app);
const distDir = join(appDir, '.next');

// The build names modules `[project]/<path from the workspace root>`.
function workspaceRoot() {
  for (let dir = appDir; ; dir = dirname(dir)) {
    if (existsSync(join(dir, 'pnpm-workspace.yaml'))) return dir;
    if (dirname(dir) === dir)
      throw new IncompleteScan('No pnpm-workspace.yaml above the app.');
  }
}

function compilerOptions(): ts.CompilerOptions {
  const config = ts.readConfigFile(join(appDir, 'tsconfig.json'), (path) =>
    ts.sys.readFile(path)
  ).config;
  return {
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    ...(config &&
      ts.parseJsonConfigFileContent(config, ts.sys, appDir).options),
    allowJs: true,
  };
}

const options = compilerOptions();
const sources = new Map<string, ts.SourceFile>();

function parse(file: string) {
  let source = sources.get(file);
  if (!source) {
    source = ts.createSourceFile(
      file,
      readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest
    );
    sources.set(file, source);
  }
  return source;
}

// The names an import or a re-export takes from its target: 'all' for a namespace or a bare import.
function namesOf(
  clause: ts.ImportClause | ts.NamedExportBindings | undefined
): string[] | 'all' {
  if (!clause) return 'all';
  if (ts.isImportClause(clause)) {
    const bindings = clause.namedBindings;
    if (bindings && ts.isNamespaceImport(bindings)) return 'all';
    return [
      ...(clause.name ? ['default'] : []),
      ...(bindings?.elements ?? [])
        .filter((element) => !element.isTypeOnly)
        .map((element) => (element.propertyName ?? element.name).text),
    ];
  }
  if (ts.isNamespaceExport(clause)) return 'all';
  return clause.elements
    .filter((element) => !element.isTypeOnly)
    .map((element) => (element.propertyName ?? element.name).text);
}

// Collects the app files that taking `names` from `file` brings in. A re-export is followed only
// for a name that is asked for, so a feature entry adds nothing beside what is imported from it.
// `import()` is left out: lazy chunks are allowed.
function reach(
  file: string,
  names: string[] | 'all',
  reached: Set<string>,
  seen = new Set<string>()
) {
  const follow = (specifier: ts.Expression, wanted: string[] | 'all') => {
    if (!ts.isStringLiteral(specifier) || wanted.length === 0) return;
    const target = ts.resolveModuleName(specifier.text, file, options, ts.sys)
      .resolvedModule?.resolvedFileName;
    if (target && !target.includes('/node_modules/'))
      reach(target, wanted, reached, seen);
  };
  const key = `${file}\n${names === 'all' ? '*' : names.join()}`;
  if (seen.has(key)) return;
  seen.add(key);

  const { statements } = parse(file);
  const reexported = new Set<string>();
  const stars: ts.Expression[] = [];
  for (const statement of statements) {
    if (!ts.isExportDeclaration(statement) || statement.isTypeOnly) continue;
    const { exportClause, moduleSpecifier } = statement;
    if (!moduleSpecifier) continue;
    if (!exportClause) {
      stars.push(moduleSpecifier);
      continue;
    }
    if (ts.isNamespaceExport(exportClause)) {
      const name = exportClause.name.text;
      if (names === 'all' || names.includes(name))
        follow(moduleSpecifier, 'all');
      reexported.add(name);
      continue;
    }
    for (const element of exportClause.elements) {
      const name = element.name.text;
      if (element.isTypeOnly || (names !== 'all' && !names.includes(name)))
        continue;
      reexported.add(name);
      follow(moduleSpecifier, [(element.propertyName ?? element.name).text]);
    }
  }
  const local =
    names === 'all' ? names : names.filter((name) => !reexported.has(name));
  if (local !== 'all' && local.length === 0) return;
  // A name that no `export { }` matched can come from an `export *`.
  for (const star of stars) follow(star, local);
  // A file that only re-exports has nothing of its own to bring in.
  if (statements.every((statement) => ts.isExportDeclaration(statement)))
    return;
  reached.add(file);
  for (const statement of statements) {
    if (
      ts.isImportDeclaration(statement) &&
      statement.importClause?.phaseModifier !== ts.SyntaxKind.TypeKeyword
    )
      follow(statement.moduleSpecifier, namesOf(statement.importClause));
  }
}

// A Turbopack chunk pushes [script, id, ..., factory, id, ..., factory] to a global list.
function idsOf(chunk: string) {
  const context = {
    TURBOPACK: [] as unknown[][],
    document: { currentScript: null },
  };
  const file = join(distDir, chunk);
  runInNewContext(readFileSync(file, 'utf8'), context);
  return context.TURBOPACK.flatMap((pushed) => pushed.slice(1)).filter(
    (item) => typeof item === 'number' || typeof item === 'string'
  );
}

function readBuild(path: string) {
  const file = join(distDir, path);
  if (!existsSync(file))
    throw new IncompleteScan(`${file} is missing. Run next build first.`);
  return readFileSync(file, 'utf8');
}

function scan() {
  const root = workspaceRoot();
  const pages = Object.keys(
    JSON.parse(readBuild('server/app-paths-manifest.json'))
  ).filter((key) => key.endsWith('/page') && !key.startsWith('/_'));
  if (pages.length === 0)
    throw new IncompleteScan('The build has no app routes.');

  const sourceDir = [join(appDir, 'src/app'), join(appDir, 'app')].find((dir) =>
    existsSync(dir)
  );
  if (!sourceDir) throw new IncompleteScan('The app has no app folder.');
  const sourceOf = (path: string) =>
    ['tsx', 'ts', 'jsx', 'js']
      .map((extension) => join(sourceDir, `${path}.${extension}`))
      .find((file) => existsSync(file));
  // The build names an entry by its path without the extension.
  const entryName = (file: string) =>
    `[project]/${relative(root, file).replace(/\.\w+$/, '')}`;

  const routes = pages.map((key) => {
    const context = {
      globalThis: {} as { __RSC_MANIFEST?: Record<string, ClientReferences> },
    };
    runInNewContext(
      readBuild(`server/app${key}_client-reference-manifest.js`),
      context
    );
    const manifest = context.globalThis.__RSC_MANIFEST?.[key];
    const page = sourceOf(key.slice(1));
    if (!manifest || !page)
      throw new IncompleteScan(`No manifest or no source for ${key}.`);

    const segments = key.slice(1).split('/').slice(0, -1);
    const folders = [
      '',
      ...segments.map((_, index) => segments.slice(0, index + 1).join('/')),
    ];
    const roots = [
      page,
      ...folders.flatMap((folder) =>
        ['layout', 'loading', 'error', 'template', 'not-found'].flatMap(
          (name) => sourceOf(join(folder, name)) ?? []
        )
      ),
    ];
    // A page without client components of its own has no entry, but its layouts do.
    const chunks = new Set(
      roots.flatMap((file) => manifest.entryJSFiles[entryName(file)] ?? [])
    );
    if (chunks.size === 0)
      throw new IncompleteScan(`The build lists no chunks for ${key}.`);
    const route = `/${segments.filter((segment) => !/^\(.*\)$/.test(segment)).join('/')}`;
    return { route, roots, chunks, manifest };
  });

  // Every client component of the app, from all routes: path by module id.
  const prefix = `[project]/${relative(root, appDir)}/`;
  const components = new Map<number | string, string>();
  for (const { manifest } of routes) {
    for (const [name, { id }] of Object.entries(manifest.clientModules)) {
      const path = name.split(' ')[0];
      if (path.startsWith(prefix) && !path.includes('/node_modules/'))
        components.set(id, path.slice('[project]/'.length));
    }
  }
  if (components.size === 0)
    throw new IncompleteScan('The build lists no client components.');

  const chunkIds = new Map<string, (number | string)[]>();
  return routes.map(({ route, roots, chunks }) => {
    const rendered = new Set<string>();
    for (const file of roots) reach(file, 'all', rendered);
    const allowed = new Set(
      [...rendered].map((file) => relative(root, file).replaceAll('\\', '/'))
    );
    const extra = new Set<string>();
    for (const chunk of chunks) {
      let ids = chunkIds.get(chunk);
      if (!ids) chunkIds.set(chunk, (ids = idsOf(chunk)));
      for (const id of ids) {
        const path = components.get(id);
        if (path && !allowed.has(path)) extra.add(path);
      }
    }
    return { route, extra: [...extra].toSorted() };
  });
}

try {
  const failed = scan()
    .filter(({ extra }) => extra.length > 0)
    .toSorted((one, other) => one.route.localeCompare(other.route));
  for (const { route, extra } of failed) {
    console.error(route);
    for (const path of extra) console.error(`  ${path}`);
  }
  if (failed.length > 0) {
    console.error(
      `${failed.length} routes ship client components that they do not render.`
    );
    process.exit(1);
  }
  console.log('Every route ships only the client components it renders.');
} catch (error) {
  if (!(error instanceof IncompleteScan)) throw error;
  console.error(`Scan incomplete, so it does not pass: ${error.message}`);
  process.exit(1);
}
