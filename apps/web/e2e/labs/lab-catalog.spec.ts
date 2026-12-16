import { randomUUID } from 'node:crypto';

import { setRole } from '../auth/auth-actions';
import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';
import { cleanupCatalogLab } from './lab-actions';

test('LB2: users cannot read or write catalog labs through the proxy', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const headers = { Origin: new URL(page.url()).origin };
  const id = randomUUID();
  const responses = [
    await page.request.get('/api/admin/labs'),
    await page.request.post('/api/admin/labs', {
      data: { id, name: 'Riverside Film Lab' },
      headers,
    }),
    await page.request.get(`/api/admin/labs/${id}`),
    await page.request.put(`/api/admin/labs/${id}`, {
      data: {
        name: 'Riverside Film Lab',
        status: 'active',
        expectedVersion: 1,
      },
      headers,
    }),
  ];
  for (const response of responses) {
    expect(response.status()).toBe(403);
    expect((await response.json()).code).toBe('FORBIDDEN');
  }
});

test('LB1: an administrator adds a public lab that every account finds in Labs', async ({
  page,
  browser,
  baseURL,
  registeredUser,
  otherRegisteredUser,
}) => {
  const name = `E2E catalog lab ${randomUUID()}`;
  const photographerContext = await browser.newContext({ baseURL });
  try {
    setRole(registeredUser.email, 'admin');
    await signInTo(page, registeredUser);
    await page.goto('/admin');
    const nav = page.getByRole('link', { name: /^(Film stocks|Labs)$/ });
    await expect(nav).toHaveText(['Film stocks', 'Labs']);
    await page.getByRole('link', { name: 'Labs', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Lab catalog' })
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /^Active/ })).toBeVisible();

    await page.getByRole('button', { name: 'Add catalog lab' }).click();
    await expect(page.getByText('Visible to every account.')).toBeVisible();
    await page.getByLabel('Name').fill(name);
    await page.getByLabel('City or area (optional)').fill('Porto');
    await page
      .getByRole('button', { name: 'Add catalog lab', exact: true })
      .click();
    await expect(page).toHaveURL(/\/admin\/labs\/[\w-]+\/edit$/);

    // Another account finds it on its next load.
    const photographerPage = await photographerContext.newPage();
    await signInTo(photographerPage, otherRegisteredUser);
    await photographerPage.goto(
      `/film/labs?source=catalog&search=${encodeURIComponent(name)}`
    );
    await expect(
      photographerPage.getByRole('link', { name, exact: true })
    ).toBeVisible();

    // Archive asks first, then leaves discovery; Restore brings it back.
    await page.goto(`/admin/labs?search=${encodeURIComponent(name)}`);
    await page.getByRole('button', { name: `Actions for ${name}` }).click();
    await expect(page.getByRole('menuitem')).toHaveText(['Edit', 'Archive']);
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Archive' })
      .click();
    await page.getByRole('button', { name: /^Archived/ }).click();
    const row = page.getByRole('row', { name: new RegExp(name) });
    await expect(row).toContainText('Archived');

    await photographerPage.reload();
    await expect(
      photographerPage.getByRole('link', { name, exact: true })
    ).toHaveCount(0);

    await page.getByRole('button', { name: `Actions for ${name}` }).click();
    await page.getByRole('menuitem', { name: 'Restore' }).click();
    await expect(row).toHaveCount(0);
    await photographerPage.reload();
    await expect(
      photographerPage.getByRole('link', { name, exact: true })
    ).toBeVisible();
  } finally {
    await photographerContext.close();
    cleanupCatalogLab(name);
  }
});
