import { randomUUID } from 'node:crypto';

import { expect, type Page } from '@playwright/test';

import type { CreateCameraBody, Mount } from '@roll-bound/contracts';

/** The shared mount list, read through the web app's api proxy. */
export async function mountNamed(page: Page, name: string) {
  const mounts = (await (
    await page.request.get('/api/mounts')
  ).json()) as Mount[];
  const mount = mounts.find((item) => item.name === name);
  expect(mount, `mount ${name}`).toBeDefined();
  return mount!;
}

/** Adds a camera through the web app's api proxy, as the signed-in user: a Nikon S2 on the S mount by default. */
export async function addCamera(
  page: Page,
  fields: Partial<CreateCameraBody> = {}
) {
  const body = {
    id: randomUUID(),
    brand: 'Nikon',
    model: 'S2',
    nickname: null,
    format: '35mm',
    lensType: 'interchangeable',
    mountId: (await mountNamed(page, 'S')).id,
    builtInLens: null,
    ...fields,
  } as CreateCameraBody;
  // The proxy refuses writes whose Origin is not the web app.
  const origin = new URL(page.url()).origin;
  const res = await page.request.post('/api/gear/cameras', {
    data: body,
    headers: { Origin: origin },
  });
  expect(res.ok()).toBe(true);
  return body;
}

export const CANONET = {
  brand: 'Canon',
  model: 'Canonet QL17',
  lensType: 'fixed',
  mountId: null,
  builtInLens: {
    name: 'Canon Lens 40mm f/1.7',
    focalMinMm: 40,
    focalMaxMm: 40,
    maxApertureWide: 1.7,
    maxApertureTele: null,
    apertures: [],
    serialNumber: '987654',
  },
  serialNumber: '089241',
} satisfies Partial<CreateCameraBody>;
