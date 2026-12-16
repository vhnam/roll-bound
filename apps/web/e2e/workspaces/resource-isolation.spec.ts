import type { Page } from '@playwright/test';

import { setRole } from '../auth/auth-actions';
import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';

// Text that only one workspace's code holds. A script containing it belongs to that workspace.
const ADMIN_ONLY = [
  'Admin home',
  'Add the first mount for photographers to choose.',
  'Every photographer sees this name.',
  'Film stock catalog',
  'Lab catalog',
  'Scanner catalog',
  'Add catalog scanner',
  'Visible to every account.',
];
const USER_ONLY = ['Add lens', 'Shutter speeds', 'Aperture markings'];

const USER_SCREENS = [
  '/',
  '/gear/cameras',
  '/gear/cameras/new',
  '/gear/lenses',
  '/gear/lenses/new',
  '/account',
  '/film/stocks',
  '/film/stocks/new',
  '/film/stocks/00000000-0000-4000-8000-000000000000/edit',
  '/film/labs',
  '/film/labs/new',
  '/film/scanners',
  '/film/scanners/new',
];
const ADMIN_SCREENS = [
  '/admin',
  '/admin/mounts',
  '/admin/mounts/new',
  '/admin/account',
  '/admin/film-stocks',
  '/admin/film-stocks/new',
  '/admin/film-stocks/00000000-0000-4000-8000-000000000000/edit',
  '/admin/labs',
  '/admin/labs/new',
  '/admin/labs/00000000-0000-4000-8000-000000000000/edit',
  '/admin/scanners',
  '/admin/scanners/new',
  '/admin/scanners/00000000-0000-4000-8000-000000000000/edit',
];

/** Opens each screen and returns every script and style body, and every api path, it asked for. */
async function visit(page: Page, screens: string[]) {
  const assets = new Map<string, Promise<string>>();
  const apiPaths = new Set<string>();
  page.on('response', (response) => {
    const { pathname } = new URL(response.url());
    if (pathname.startsWith('/api/')) apiPaths.add(pathname);
    if (/\.(js|css)$/.test(pathname)) assets.set(pathname, response.text());
  });

  for (const screen of screens) {
    await page.goto(screen);
    // Lets prefetches and background requests start.
    await page.waitForLoadState('networkidle');
  }

  const bodies = await Promise.all(
    [...assets].map(async ([path, body]) => ({ path, text: await body }))
  );
  return { bodies, apiPaths: [...apiPaths] };
}

/** `script: marker` for each marker found, so a failure names what leaked. */
const found = (
  bodies: { path: string; text: string }[],
  markers: string[]
): string[] =>
  bodies.flatMap(({ path, text }) =>
    markers
      .filter((marker) => text.includes(marker))
      .map((marker) => `${path}: ${marker}`)
  );

test.beforeEach(async ({ page, registeredUser }) => {
  await signInTo(page, registeredUser);
});

for (const role of ['user', 'admin'] as const) {
  test(`WS9: the User Workspace loads nothing of the Admin Workspace (${role})`, async ({
    context,
    registeredUser,
  }) => {
    setRole(registeredUser.email, role);
    const { bodies, apiPaths } = await visit(
      await context.newPage(),
      USER_SCREENS
    );

    // Guards against a marker that no longer exists, which would pass anything.
    expect(found(bodies, USER_ONLY)).not.toEqual([]);
    expect(found(bodies, ADMIN_ONLY)).toEqual([]);
    expect(apiPaths.filter((path) => path.startsWith('/api/admin/'))).toEqual(
      []
    );
  });
}

test('WS10: the Admin Workspace loads nothing of the User Workspace', async ({
  context,
  registeredUser,
}) => {
  setRole(registeredUser.email, 'admin');
  const { bodies, apiPaths } = await visit(
    await context.newPage(),
    ADMIN_SCREENS
  );

  expect(found(bodies, ADMIN_ONLY)).not.toEqual([]);
  expect(found(bodies, USER_ONLY)).toEqual([]);
  expect(
    apiPaths.filter((path) => /^\/api\/gear\/(cameras|lenses)/.test(path))
  ).toEqual([]);
});
