import { resolve } from 'node:path';

import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { serverImports } from './server-imports.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const web = {
  rules: [
    {
      protected: ['apps/web/src/server/env'],
      allow: [
        'apps/web/src/server/**',
        'apps/web/next.config.ts',
        'apps/web/playwright*.config.ts',
        'apps/web/e2e/auth/*.ts',
      ],
    },
    {
      protected: ['apps/web/src/server/**'],
      allow: [
        'apps/web/src/server/**',
        'apps/web/src/app/**/{page,layout,route}.{ts,tsx}',
        'apps/web/src/i18n/request.ts',
      ],
    },
  ],
};
const landing = {
  rules: [
    {
      protected: ['node:fs', 'fs'],
      allow: ['apps/landing/src/features/landing/components/drawing.tsx'],
    },
  ],
};

const repoFile = (path: string) =>
  resolve(import.meta.dirname, '../../..', path);

const web_ = (filename: string, code: string) => ({
  filename: repoFile(`apps/web/${filename}`),
  code,
  options: [web],
});
const landing_ = (filename: string, code: string) => ({
  filename: repoFile(`apps/landing/${filename}`),
  code,
  options: [landing],
});
const session = `import { x } from '#/server/auth/session';`;
const fail = { errors: 1 };

new RuleTester().run('server-imports', serverImports as never, {
  valid: [
    web_('src/app/admin/page.tsx', session),
    web_(
      'src/app/api/[...path]/route.ts',
      `import { p } from '#/server/api/api-proxy';`
    ),
    web_('src/server/auth/session.ts', `import { env } from '#/server/env';`),
    web_('src/i18n/request.ts', session),
    web_('next.config.ts', `import './src/server/env';`),
    web_('playwright.config.ts', `import { env } from './src/server/env';`),
    web_('e2e/auth/session.spec.ts', `import { env } from '#/server/env';`),
    // Type-only imports emit no browser code.
    web_(
      'src/features/gear/a.ts',
      `import type { X } from '#/server/auth/session';`
    ),
    web_(
      'src/features/gear/a.ts',
      `import { type X, type Y } from '#/server/auth/session';`
    ),
    web_(
      'src/features/gear/a.ts',
      `export { type X } from '#/server/auth/session';`
    ),
    // A local binding named require is not the CommonJS loader.
    web_(
      'src/features/gear/a.ts',
      `const require = (name) => name;\nrequire('#/server/auth/session');`
    ),
    web_(
      'src/features/gear/a.ts',
      `function f(require) {\n  return require(name);\n}`
    ),
    // Authorized dynamic, require and computed forms pass.
    web_(
      'src/app/admin/page.tsx',
      `const m = await import('#/server/auth/session');`
    ),
    web_(
      'src/app/admin/page.tsx',
      `const m = require('./../../server/auth/session');`
    ),
    web_(
      'src/app/admin/page.tsx',
      `const m = await import(flag ? '#/server/auth/session' : '#/shared/a');`
    ),
    web_(
      'src/features/gear/a.ts',
      `const m = await import(flag ? '#/shared/a' : './b');`
    ),
    web_('src/features/gear/a.ts', `const m = await import(\`#/shared/a\`);`),
    web_('src/features/gear/a.ts', `const m = require('#/shared/a');`),
    landing_(
      'src/features/landing/components/drawing.tsx',
      `import { readFileSync } from 'node:fs';`
    ),
    landing_(
      'src/features/landing/components/landing-page.tsx',
      `import { env } from '#/shared/lib/env';`
    ),
  ],
  invalid: [
    { ...web_('src/features/gear/a.ts', session), ...fail },
    {
      ...web_(
        'src/shared/lib/a.ts',
        `import { x } from '../../server/auth/session';`
      ),
      ...fail,
    },
    { ...web_('src/brand-new/a.ts', session), ...fail },
    { ...web_('pages/a.tsx', session), ...fail },
    {
      ...web_('src/app/a.ts', `export { x } from '#/server/auth/session';`),
      ...fail,
    },
    // One value specifier among type specifiers still emits code.
    {
      ...web_(
        'src/features/a.ts',
        `import { type X, y } from '#/server/auth/session';`
      ),
      ...fail,
    },
    {
      ...web_(
        'src/features/a.ts',
        `export { type X, y } from '#/server/auth/session';`
      ),
      ...fail,
    },
    // Source-root and same-directory spellings reach the same module.
    {
      ...web_(
        'src/features/a.ts',
        `import { x } from 'src/server/auth/session';`
      ),
      ...fail,
    },
    {
      ...web_(
        'src/features/a.ts',
        `import { x } from '../server/auth/session';`
      ),
      ...fail,
    },
    {
      ...web_('src/features/a.ts', `export * from '#/server/auth/session';`),
      ...fail,
    },
    {
      ...web_(
        'src/features/a.ts',
        `const m = await import('#/server/auth/session');`
      ),
      ...fail,
    },
    {
      ...web_(
        'src/features/a.ts',
        `const m = require('#/server/auth/session');`
      ),
      ...fail,
    },
    {
      ...web_(
        'src/features/a.ts',
        `const m = require(\`#/server/auth/session\`);`
      ),
      ...fail,
    },
    // Every possible target is checked, and an unknown one fails.
    {
      ...web_(
        'src/features/a.ts',
        `const m = await import(flag ? '#/shared/a' : '#/server/auth/session');`
      ),
      ...fail,
    },
    {
      ...web_(
        'src/features/a.ts',
        `const m = await import('#/server/' + name);`
      ),
      ...fail,
    },
    { ...web_('src/features/a.ts', `const m = await import(name);`), ...fail },
    {
      ...web_('src/features/a.ts', `const m = require(\`#/server/\${name}\`);`),
      ...fail,
    },
    {
      ...web_(
        'src/features/a.ts',
        `const m = await import(name ?? '#/shared/a');`
      ),
      ...fail,
    },
    // An allowed filename never grants a client module access.
    { ...web_('src/app/admin/page.tsx', `'use client';\n${session}`), ...fail },
    // i18n/request.ts reads the session, not the environment.
    {
      ...web_('src/i18n/request.ts', `import { env } from '#/server/env';`),
      ...fail,
    },
    {
      ...web_('src/app/admin/page.tsx', `import { env } from '#/server/env';`),
      ...fail,
    },
    { ...web_('e2e/auth/a.spec.ts', session), ...fail },
    // Nothing is allowed when the allowlist is empty.
    {
      ...web_('src/server/a.ts', session),
      options: [
        { rules: [{ protected: ['apps/web/src/server/**'], allow: [] }] },
      ],
      ...fail,
    },
    // Landing does not inherit the web exceptions, and keeps node:fs narrow.
    {
      ...landing_(
        'src/features/landing/components/landing-page.tsx',
        `import fs from 'node:fs';`
      ),
      ...fail,
    },
    {
      ...landing_('src/app/page.tsx', `import { readFileSync } from 'fs';`),
      ...fail,
    },
  ],
});
