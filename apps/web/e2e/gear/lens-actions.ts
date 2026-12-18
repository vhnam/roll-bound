import { randomUUID } from 'node:crypto';

import { expect, type Page } from '@playwright/test';

import type { CreateLensBody } from '@roll-bound/contracts';

import { signIn } from '../auth/auth-actions';
import type { TestUser } from '../auth/auth-fixtures';

export async function signInTo(page: Page, user: TestUser) {
  await signIn(page, user.email, user.password);
  await page.waitForURL((url) => !url.pathname.startsWith('/auth'));
}

/** Adds a 50mm f/1.8 lens through the web app's api proxy, as the signed-in user. */
export async function addLens(
  page: Page,
  fields: Partial<
    Pick<
      CreateLensBody,
      | 'brand'
      | 'model'
      | 'nickname'
      | 'mountId'
      | 'serialNumber'
      | 'apertures'
      | 'condition'
      | 'purchaseDate'
      | 'purchasePrice'
      | 'notes'
    >
  > = {}
) {
  const body = {
    id: randomUUID(),
    brand: 'Nikon',
    model: 'Nikkor 50mm',
    nickname: null,
    mountId: null,
    focalMinMm: 50,
    focalMaxMm: 50,
    maxApertureWide: 1.8,
    maxApertureTele: null,
    ...fields,
  };
  // The proxy refuses writes whose Origin is not the web app.
  const origin = new URL(page.url()).origin;
  const res = await page.request.post('/api/gear/lenses', {
    data: body,
    headers: { Origin: origin },
  });
  expect(res.ok()).toBe(true);
  return body;
}
