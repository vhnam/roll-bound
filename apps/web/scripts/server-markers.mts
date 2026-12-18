import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const MARKER = /^import ['"]server-only['"];?$/m;

// Shared with tooling (next.config.ts and Playwright load it outside React).
// Browser code stays barred from it by the import rule.
export const MARKER_EXCEPTIONS = ['env.ts'];

/** Paths under `root`, relative to it, of `.ts`/`.tsx` modules without the marker. */
export function findUnmarkedServerModules(
  root: string,
  exceptions = MARKER_EXCEPTIONS
) {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
    .map((entry) => relative(root, join(entry.parentPath, entry.name)))
    .filter((path) => !exceptions.includes(path))
    .filter((path) => !MARKER.test(readFileSync(join(root, path), 'utf8')))
    .sort();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../src/server', import.meta.url));
  const missing = findUnmarkedServerModules(root);
  if (missing.length > 0) {
    console.error(
      `Missing import 'server-only' in src/server:\n${missing.map((path) => `  ${path}`).join('\n')}`
    );
    process.exit(1);
  }
}
