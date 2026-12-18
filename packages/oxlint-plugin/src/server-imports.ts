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
  specifiers?: { importKind?: string; exportKind?: string }[];
}

export interface Expression {
  type: string;
  value?: unknown;
  operator?: string;
  left?: Expression;
  right?: Expression;
  consequent?: Expression;
  alternate?: Expression;
  expressions?: Expression[];
  quasis?: { value: { cooked?: string | null } }[];
  callee?: Expression;
  name?: string;
  arguments?: Expression[];
  source?: Expression;
}

// Cap on the combinations of a computed specifier before it counts as unknown.
const MAX_TARGETS = 64;

/** Every string an expression can evaluate to, or null when that set is unknown. */
function possibleStrings(node: Expression | undefined): string[] | null {
  if (!node) return null;
  switch (node.type) {
    case 'Literal':
      return typeof node.value === 'string' ? [node.value] : null;
    case 'TemplateLiteral': {
      const first = node.quasis?.[0]?.value.cooked;
      if (typeof first !== 'string') return null;
      let results = [first];
      for (const [index, expression] of (node.expressions ?? []).entries()) {
        const parts = possibleStrings(expression);
        const tail = node.quasis?.[index + 1]?.value.cooked;
        if (!parts || typeof tail !== 'string') return null;
        results = results.flatMap((head) =>
          parts.map((part) => `${head}${part}${tail}`)
        );
        if (results.length > MAX_TARGETS) return null;
      }
      return results;
    }
    case 'ConditionalExpression': {
      const yes = possibleStrings(node.consequent);
      const no = possibleStrings(node.alternate);
      return yes && no ? [...yes, ...no] : null;
    }
    case 'LogicalExpression': {
      const left = possibleStrings(node.left);
      const right = possibleStrings(node.right);
      return left && right ? [...left, ...right] : null;
    }
    case 'BinaryExpression': {
      if (node.operator !== '+') return null;
      const left = possibleStrings(node.left);
      const right = possibleStrings(node.right);
      if (!left || !right || left.length * right.length > MAX_TARGETS)
        return null;
      return left.flatMap((head) => right.map((tail) => head + tail));
    }
    default:
      return null;
  }
}

interface Scope {
  set: Map<string, unknown>;
  upper: Scope | null;
}

export interface Context {
  filename: string;
  cwd: string;
  options: unknown[];
  sourceCode: {
    ast: { body: { type: string; directive?: string }[] };
    getScope(node: unknown): Scope;
  };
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
  } else if (specifier.startsWith('src/')) {
    // Source-root path, as a baseUrl of the app would resolve it.
    const app = /^apps\/[^/]+/.exec(importer)?.[0];
    if (!app) return [specifier];
    path = posix.join(app, specifier);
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

    /** The rule that forbids this importer to reach the specifier, if any. */
    function denyingRule(specifier: string) {
      const candidates = targets(specifier, importer);
      for (const rule of rules) {
        if (!candidates.some((target) => isMatch(target, rule.protected)))
          continue;
        // The first rule that protects the target decides, so list narrower ones first.
        return !isClient && isMatch(importer, rule.allow) ? null : rule;
      }
      return null;
    }

    function report(node: unknown, specifier: string, rule: ServerImportsRule) {
      context.report({
        node,
        message: `"${specifier}" is a server module and ${importer} may not import it. ${isClient ? 'A client module never may. ' : ''}Allowed importers: ${rule.allow.join(', ') || 'none'}.`,
      });
    }

    function check(node: ImportNode) {
      const specifier = node.source?.value;
      // Type-only imports emit no browser code.
      if (typeof specifier !== 'string') return;
      if (node.importKind === 'type' || node.exportKind === 'type') return;
      // `import { type X }` emits no code when every specifier is a type.
      const { specifiers = [] } = node;
      if (
        specifiers.length > 0 &&
        specifiers.every(
          (item) => item.importKind === 'type' || item.exportKind === 'type'
        )
      )
        return;
      const rule = denyingRule(specifier);
      if (rule) report(node, specifier, rule);
    }

    // import() and require(): every possible target must be known and allowed.
    function checkComputed(node: unknown, argument: Expression | undefined) {
      const specifiers = possibleStrings(argument);
      if (!specifiers) {
        context.report({
          node,
          message:
            'The import target cannot be determined, so it may reach a server module. Use a literal path.',
        });
        return;
      }
      for (const specifier of specifiers) {
        const rule = denyingRule(specifier);
        if (rule) return report(node, specifier, rule);
      }
    }

    // A local `require` (variable or parameter) is not the CommonJS loader.
    function isDeclared(name: string, node: unknown) {
      for (
        let scope: Scope | null = context.sourceCode.getScope(node);
        scope;
        scope = scope.upper
      )
        if (scope.set.has(name)) return true;
      return false;
    }

    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: (node: Expression) => checkComputed(node, node.source),
      CallExpression: (node: Expression) => {
        if (
          node.callee?.type === 'Identifier' &&
          node.callee.name === 'require' &&
          !isDeclared('require', node)
        )
          checkComputed(node, node.arguments?.[0]);
      },
    };
  },
};
