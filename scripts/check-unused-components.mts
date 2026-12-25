// Fails when a route of a finished `next build` ships a client component that it does not render.
// Usage: node scripts/check-unused-components.mts [--app <app dir>]
// It reads the build in <app>/.next, so build first: a stale build gives stale answers.
import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { runInNewContext } from 'node:vm';

import ts from 'typescript';

import {
  IncompleteScan,
  parseAppArgs,
  runCheck,
  workspaceRoot,
} from './check-shared.mts';

type ClientReferences = {
  clientModules: Record<string, { id: number | string }>;
  entryJSFiles: Record<string, string[]>;
};

const { appDir } = parseAppArgs({});
const distDir = join(appDir, '.next');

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

const importedName = (element: ts.ImportSpecifier | ts.ExportSpecifier) =>
  (element.propertyName ?? element.name).text;

// The names that a file's own code mentions. Imports, export lists and types do not count.
function mentionsOf(source: ts.SourceFile) {
  const mentioned = new Set<string>();
  const visit = (node: ts.Node) => {
    if (
      ts.isImportDeclaration(node) ||
      ts.isExportDeclaration(node) ||
      ts.isInterfaceDeclaration(node) ||
      ts.isTypeAliasDeclaration(node) ||
      // `extends Base` is a type node to the compiler, but it runs.
      (ts.isTypeNode(node) && !ts.isExpressionWithTypeArguments(node))
    )
      return;
    if (ts.isIdentifier(node)) mentioned.add(node.text);
    ts.forEachChild(node, visit);
  };
  visit(source);
  return mentioned;
}

// What an import takes from its target, for the bindings that `used` accepts: 'all' for a
// namespace or a bare import.
function namesOf(
  clause: ts.ImportClause | undefined,
  used: (local: string) => boolean
): string[] | 'all' {
  if (!clause) return 'all';
  const bindings = clause.namedBindings;
  if (bindings && ts.isNamespaceImport(bindings))
    return used(bindings.name.text) ? 'all' : [];
  return [
    ...(clause.name && used(clause.name.text) ? ['default'] : []),
    ...(bindings?.elements ?? [])
      .filter((element) => !element.isTypeOnly && used(element.name.text))
      .map(importedName),
  ];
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

  const source = parse(file);
  const { statements } = source;
  const wants = (name: string) => names === 'all' || names.includes(name);
  // `export { X }` without `from`, by the local name it takes.
  const exportedLocals = new Set<string>();
  const reexported = new Set<string>();
  const stars: ts.Expression[] = [];
  for (const statement of statements) {
    if (!ts.isExportDeclaration(statement) || statement.isTypeOnly) continue;
    const { exportClause, moduleSpecifier } = statement;
    if (!moduleSpecifier) {
      if (exportClause && ts.isNamedExports(exportClause))
        for (const element of exportClause.elements) {
          const name = element.name.text;
          if (element.isTypeOnly || !wants(name)) continue;
          exportedLocals.add(importedName(element));
          reexported.add(name);
        }
      continue;
    }
    if (!exportClause) {
      stars.push(moduleSpecifier);
      continue;
    }
    if (ts.isNamespaceExport(exportClause)) {
      const name = exportClause.name.text;
      if (wants(name)) follow(moduleSpecifier, 'all');
      reexported.add(name);
      continue;
    }
    for (const element of exportClause.elements) {
      const name = element.name.text;
      if (element.isTypeOnly || !wants(name)) continue;
      reexported.add(name);
      follow(moduleSpecifier, [importedName(element)]);
    }
  }
  const local =
    names === 'all' ? names : names.filter((name) => !reexported.has(name));
  const imports = statements.filter(
    (statement) =>
      ts.isImportDeclaration(statement) &&
      statement.importClause?.phaseModifier !== ts.SyntaxKind.TypeKeyword
  ) as ts.ImportDeclaration[];
  // An import that is only exported again is a re-export too.
  for (const { importClause, moduleSpecifier } of imports) {
    const wanted = namesOf(importClause, (name) => exportedLocals.has(name));
    if (importClause) follow(moduleSpecifier, wanted);
  }
  if (local !== 'all' && local.length === 0) return;
  // A name that no `export { }` matched can come from an `export *`.
  for (const star of stars) follow(star, local);
  // A file that only passes names on has nothing of its own to bring in.
  if (
    statements.every(
      (statement) =>
        ts.isExportDeclaration(statement) || ts.isImportDeclaration(statement)
    ) &&
    imports.every(({ importClause }) => importClause)
  )
    return;
  reached.add(file);
  const mentioned = mentionsOf(source);
  for (const { importClause, moduleSpecifier } of imports)
    follow(
      moduleSpecifier,
      namesOf(importClause, (name) => mentioned.has(name))
    );
}

const isId = (item: unknown) =>
  typeof item === 'number' || typeof item === 'string';

// A Turbopack chunk pushes [script, id, ..., factory, id, ..., factory] to a global list. The
// runtime pushes [script, what to start] instead, which holds no module.
function idsOf(chunk: string) {
  const context = {
    TURBOPACK: [] as unknown[][],
    document: { currentScript: null },
  };
  const file = join(distDir, chunk);
  runInNewContext(readFileSync(file, 'utf8'), context);
  const pushes = context.TURBOPACK.map((pushed) => pushed.slice(1));
  const readable = (items: unknown[]) =>
    items.some(isId) ||
    items.some(
      (item) =>
        typeof item === 'object' && item !== null && 'runtimeModuleIds' in item
    );
  if (pushes.length === 0 || !pushes.every(readable))
    throw new IncompleteScan(
      `Cannot read the module ids of the chunk ${file}.`
    );
  return pushes.flat().filter(isId);
}

function readBuild(path: string) {
  const file = join(distDir, path);
  if (!existsSync(file))
    throw new IncompleteScan(`${file} is missing. Run next build first.`);
  return readFileSync(file, 'utf8');
}

function scan() {
  // The build names modules `[project]/<path from the workspace root>`.
  const root = workspaceRoot(appDir);
  const pages = Object.keys(
    JSON.parse(readBuild('server/app-paths-manifest.json'))
    // `/_global-error` is Next's own page, outside the app's layouts. `/_not-found` is checked: it
    // renders the app's root layout and not-found.
  ).filter((key) => key.endsWith('/page') && key !== '/_global-error/page');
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
    if (!manifest || (!page && key !== '/_not-found/page'))
      throw new IncompleteScan(`No manifest or no source for ${key}.`);

    const segments = key.slice(1).split('/').slice(0, -1);
    const folders = [
      '',
      ...segments.map((_, index) => segments.slice(0, index + 1).join('/')),
    ];
    const roots = [
      ...(page ? [page] : []),
      ...folders.flatMap((folder) =>
        ['layout', 'loading', 'error', 'template', 'not-found'].flatMap(
          (name) => sourceOf(join(folder, name)) ?? []
        )
      ),
    ];
    // Only a page that renders no client component has no entry. Its layouts still have theirs.
    const unlisted = page && !manifest.entryJSFiles[entryName(page)];
    const chunks = new Set(
      roots.flatMap((file) => manifest.entryJSFiles[entryName(file)] ?? [])
    );
    if (chunks.size === 0)
      throw new IncompleteScan(`The build lists no chunks for ${key}.`);
    const route = `/${segments.filter((segment) => !/^\(.*\)$/.test(segment)).join('/')}`;
    return {
      route,
      roots,
      chunks,
      manifest,
      unlistedPage: unlisted ? page : undefined,
    };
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
  const isComponent = new Set(components.values());
  const pathOf = (file: string) => relative(root, file).replaceAll('\\', '/');
  return routes.map(({ route, roots, chunks, unlistedPage }) => {
    if (unlistedPage) {
      const own = new Set<string>();
      reach(unlistedPage, 'all', own);
      if ([...own].some((file) => isComponent.has(pathOf(file))))
        throw new IncompleteScan(
          `The build lists no entry for the page of ${route}.`
        );
    }
    const rendered = new Set<string>();
    for (const file of roots) reach(file, 'all', rendered);
    const allowed = new Set([...rendered].map(pathOf));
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

await runCheck(() => {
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
});
