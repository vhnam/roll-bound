import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  // The app's `@/` alias (tsconfig paths).
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // The contracts source, so tests don't need packages/contracts built first.
      '@roll-bound/contracts': fileURLToPath(
        new URL('../../packages/contracts/src/index.ts', import.meta.url)
      ),
    },
  },
  // The tsconfig keeps JSX for Next.js; tests that import the gear index load components.
  oxc: { jsx: { runtime: 'automatic' } },
  // Unit tests only: e2e/ holds the Playwright specs.
  test: { dir: 'src' },
});
