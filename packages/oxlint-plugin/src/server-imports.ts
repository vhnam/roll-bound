import { dirname, posix, relative, resolve } from 'node:path';

/** One protected module set. Paths are relative to the repository root. */
export interface ServerImportsRule {
  /** Globs for repo-relative paths (without extension) or bare module names. */
  protected: string[];
  /** Globs for repo-relative importer paths. Empty allows no importer. */
  allow: string[];
}

export interface ServerImportsOptions {
  rules: ServerImportsRule[];
}

// The rule only reads what it needs from the ESTree nodes oxlint passes in.
export interface ImportNode {
  source?: { value: unknown } | null;
  importKind?: string;
  exportKind?: string;
}

export interface Context {
  filename: string;
  cwd: string;
  options: unknown[];
  sourceCode: { ast: { body: { type: string; directive?: string }[] } };
  report(descriptor: { node: unknown; message: string }): void;
}

const REPO_ROOT = resolve(import.meta.dirname, '../../..');

function toRepoPath(absolute: string) {
  return relative(REPO_ROOT, absolute).split('\\').join('/');
}

/** Candidate names for a specifier: the bare name, or the repo path it resolves to. */
function targets(specifier: string, importer: string) {
  let path: string;
  if (specifier.startsWith('#/')) {
    // Both apps map `#/*` to their own `src/*`.
    const app = /^apps\/[^/]+/.exec(importer)?.[0];
    if (!app) return [specifier];
    path = posix.join(app, 'src', specifier.slice(2));
  } else if (specifier.startsWith('.')) {
    path = toRepoPath(
      resolve(dirname(resolve(REPO_ROOT, importer)), specifier)
    );
  } else {
    return [specifier];
  }
  path = path.replace(/\.(?:[cm]?[jt]sx?)$/, '');
  return [path, `${path}/index`];
}

const isMatch = (value: string, globs: string[]) =>
  globs.some((glob) => posix.matchesGlob(value, glob));

export const serverImports = {
  meta: {
    type: 'problem',
    schema: [{ type: 'object' }],
    docs: {
      description:
        'Default-deny imports of server modules, except from their allowed importers.',
    },
  },
  create(context: Context) {
    const { rules } = (context.options[0] ?? {
      rules: [],
    }) as ServerImportsOptions;
    const importer = toRepoPath(resolve(context.cwd, context.filename));
    // An allowed filename never grants access to a client module.
    const isClient = context.sourceCode.ast.body.some(
      (node) =>
        node.type === 'ExpressionStatement' && node.directive === 'use client'
    );

    function check(node: ImportNode) {
      const specifier = node.source?.value;
      // Type-only imports emit no browser code.
      if (typeof specifier !== 'string') return;
      if (node.importKind === 'type' || node.exportKind === 'type') return;

      const candidates = targets(specifier, importer);
      for (const rule of rules) {
        if (!candidates.some((target) => isMatch(target, rule.protected)))
          continue;
        // The first rule that protects the target decides, so list narrower ones first.
        if (!isClient && isMatch(importer, rule.allow)) return;
        context.report({
          node,
          message: `"${specifier}" is a server module and ${importer} may not import it. ${isClient ? 'A client module never may. ' : ''}Allowed importers: ${rule.allow.join(', ') || 'none'}.`,
        });
        return;
      }
    }

    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
    };
  },
};
