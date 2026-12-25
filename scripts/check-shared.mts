// What the two checks of a production build share.
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

// The check could not look at everything, so it must not pass.
export class IncompleteScan extends Error {}

export function workspaceRoot(from: string) {
  for (let dir = from; ; dir = dirname(dir)) {
    if (existsSync(join(dir, 'pnpm-workspace.yaml'))) return dir;
    if (dirname(dir) === dir)
      throw new IncompleteScan('No pnpm-workspace.yaml above the app.');
  }
}

// Parses `--app <dir>`, and the check's own options beside it.
export function parseAppArgs<Options extends Record<string, object>>(
  options: Options
) {
  const { values } = parseArgs({
    options: { ...options, app: { type: 'string', default: '.' } },
  });
  return { values, appDir: resolve(values.app as string) };
}

export async function runCheck(check: () => void | Promise<void>) {
  try {
    await check();
  } catch (error) {
    if (!(error instanceof IncompleteScan)) throw error;
    console.error(`Scan incomplete, so it does not pass: ${error.message}`);
    process.exit(1);
  }
}
