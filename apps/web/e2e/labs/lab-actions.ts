import { execFileSync } from 'node:child_process';

/** Deletes a public lab named `E2E catalog lab <uuid>`, which no account deletion removes. */
export function cleanupCatalogLab(name: string) {
  execFileSync(
    'pnpm',
    [
      '--filter',
      '@roll-bound/api',
      'exec',
      'node',
      'scripts/with-e2e-db.ts',
      'node',
      'test/support/cleanup-catalog-lab.ts',
      name,
    ],
    { stdio: 'pipe' }
  );
}
