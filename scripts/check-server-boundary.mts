// Builds throwaway fixtures in an app and checks that Next.js enforces the
// Server and Client Component boundary. Usage: node scripts/check-server-boundary.mts web|landing
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const apps = {
  web: {
    env: {
      PORT: '3999',
      API_URL: 'http://localhost:4999',
      WEB_URL: 'http://localhost:3999',
    },
  },
  landing: {
    env: {
      NEXT_PUBLIC_WEB_URL: 'http://localhost:3999',
      NEXT_PUBLIC_SUPPORT_EMAIL: 'support@example.com',
    },
  },
};
const name = process.argv[2] as keyof typeof apps;
if (!apps[name]) {
  console.error('Usage: node scripts/check-server-boundary.mts web|landing');
  process.exit(2);
}

const appDir = fileURLToPath(new URL(`../apps/${name}/`, import.meta.url));
const distDir = '.next-boundary';
const fixtures = {
  server: join(appDir, 'src/server/boundary-fixture.ts'),
  route: join(appDir, 'src/app/boundary-fixture'),
  outside: join(appDir, 'boundary-outside'),
};

const serverModule = `import 'server-only';\nexport const secret = 'harmless-marker';\n`;
const clientBody = (imports: string, use: string) =>
  `'use client';\n${imports}\nexport function Client({ value }: { value: string }) {\n  return <p>{value}{${use}}</p>;\n}\n`;
const serverPage = `import { Client } from './client';\nimport { secret } from '../../server/boundary-fixture';\n\nexport const dynamic = 'force-dynamic';\n\nexport default function Page() {\n  return <Client value={secret.length > 0 ? 'safe' : ''} />;\n}\n`;
const importSecret = `import { secret } from '../../server/boundary-fixture';`;
const safeClient = clientBody('', "''");

const cases: {
  title: string;
  files: Record<string, string>;
  outside?: string;
  passes?: boolean;
}[] = [
  {
    title: 'server page passes safe props to a Client Component',
    files: { 'page.tsx': serverPage, 'client.tsx': safeClient },
    passes: true,
  },
  {
    title: 'Client Component imports the marked module',
    files: {
      'page.tsx': `import { Client } from './client';\nexport default function Page() {\n  return <Client value="x" />;\n}\n`,
      'client.tsx': clientBody(importSecret, 'secret'),
    },
  },
  {
    title: 'page declared as a client entry imports the marked module',
    files: {
      'page.tsx': `'use client';\n${importSecret}\nexport default function Page() {\n  return <p>{secret}</p>;\n}\n`,
    },
  },
  {
    title:
      'Client Component reaches the marked module through a helper outside src',
    outside: `import { secret } from '../src/server/boundary-fixture';\nexport const viaHelper = secret;\n`,
    files: {
      'page.tsx': `import { Client } from './client';\nexport default function Page() {\n  return <Client value="x" />;\n}\n`,
      'client.tsx': clientBody(
        `import { viaHelper } from '../../../boundary-outside/helper';`,
        'viaHelper'
      ),
    },
  },
];

function write(path: string, source: string) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, source);
}

function cleanUp() {
  for (const path of [...Object.values(fixtures), join(appDir, distDir)]) {
    rmSync(path, { recursive: true, force: true });
  }
}

function build() {
  const result = spawnSync('pnpm', ['exec', 'next', 'build'], {
    cwd: appDir,
    encoding: 'utf8',
    env: {
      ...process.env,
      ...apps[name].env,
      NEXT_DIST_DIR: distDir,
      NEXT_TELEMETRY_DISABLED: '1',
    },
  });
  return {
    status: result.status,
    output: `${result.stdout}${result.stderr}`,
  };
}

let failed = false;
try {
  for (const testCase of cases) {
    cleanUp();
    write(fixtures.server, serverModule);
    for (const [file, source] of Object.entries(testCase.files)) {
      write(join(fixtures.route, file), source);
    }
    if (testCase.outside) {
      write(join(fixtures.outside, 'helper.ts'), testCase.outside);
    }
    const { status, output } = build();
    const rejected =
      status !== 0 &&
      output.includes(
        "'server-only' cannot be imported from a Client Component"
      );
    const ok = testCase.passes ? status === 0 : rejected;
    failed ||= !ok;
    console.log(`${ok ? 'PASS' : 'FAIL'} [${name}] ${testCase.title}`);
    if (!ok) console.log(output);
  }
} finally {
  cleanUp();
}
process.exit(failed ? 1 : 0);
