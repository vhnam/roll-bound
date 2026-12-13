import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

import { filmStockSchema, type FilmStock } from '@roll-bound/contracts';

import { setRole } from '../auth/auth-actions';
import { test as base, expect } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';

export function cleanupCatalogStock(brand: string) {
  execFileSync(
    'pnpm',
    [
      '--filter',
      '@roll-bound/api',
      'exec',
      'node',
      'scripts/with-e2e-db.ts',
      'node',
      'test/support/cleanup-catalog-stock.ts',
      brand,
    ],
    { stdio: 'pipe' }
  );
}

export function stockUpdateBody(stock: FilmStock) {
  const {
    id: _id,
    scope: _scope,
    version,
    originalStock: _original,
    ...fields
  } = stock;
  return { ...fields, expectedVersion: version };
}

export const test = base.extend<{
  stock: FilmStock;
  stockScope: 'public' | 'personal';
}>({
  stockScope: ['public', { option: true }],
  stock: async ({ page, registeredUser, stockScope }, use) => {
    const brand = `E2E catalog ${randomUUID()}`;
    if (stockScope === 'public') setRole(registeredUser.email, 'admin');
    await signInTo(page, registeredUser);
    try {
      const response = await page.request.post(
        stockScope === 'public' ? '/api/admin/film-stocks' : '/api/film-stocks',
        {
          headers: { Origin: new URL(page.url()).origin },
          data: { id: randomUUID(), brand, name: 'Gold 200' },
        }
      );
      expect(response.status()).toBe(201);
      await use(filmStockSchema.parse(await response.json()));
    } finally {
      if (stockScope === 'public') cleanupCatalogStock(brand);
    }
  },
});

export { expect };
