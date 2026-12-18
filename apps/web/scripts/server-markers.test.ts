import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { findUnmarkedServerModules } from './server-markers.mts';

function serverDir(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), 'server-markers-'));
  for (const [name, source] of Object.entries(files)) {
    mkdirSync(join(root, name, '..'), { recursive: true });
    writeFileSync(join(root, name), source);
  }
  return root;
}

describe('findUnmarkedServerModules', () => {
  it('passes when every module carries the marker', () => {
    const root = serverDir({
      'a.ts': "import 'server-only';\nexport const a = 1;\n",
      'nested/b.ts': "import 'server-only';\nexport const b = 1;\n",
    });
    expect(findUnmarkedServerModules(root, [])).toEqual([]);
  });

  it('fails when a marker is removed, at any depth', () => {
    const root = serverDir({
      'a.ts': "import 'server-only';\nexport const a = 1;\n",
      'nested/b.ts': 'export const b = 1;\n',
    });
    expect(findUnmarkedServerModules(root, [])).toEqual(['nested/b.ts']);
  });

  it('allows only the listed exceptions', () => {
    const root = serverDir({
      'env.ts': 'export const env = 1;\n',
      'other.ts': 'export const other = 1;\n',
    });
    expect(findUnmarkedServerModules(root, ['env.ts'])).toEqual(['other.ts']);
  });
});
