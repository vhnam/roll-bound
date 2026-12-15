import { filmStockSchema } from '@roll-bound/contracts';

import { test, expect } from './film-stock-fixtures';

test('admin Archive confirmation shows the roll count and archives only after confirming', async ({
  page,
  stock,
}) => {
  await page.goto(`/admin/film-stocks/${stock.id}/edit`);
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('Used on 0 rolls. They keep it.');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(
    page.getByRole('button', { name: 'Archive', exact: true })
  ).toBeEnabled();
});

test('admin Edit archives and restores a stock with Undo while staying on the screen', async ({
  page,
  stock,
}) => {
  await page.goto(`/admin/film-stocks/${stock.id}/edit`);
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Archive', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Restore', exact: true })
  ).toBeEnabled();
  await expect(page).toHaveURL(`/admin/film-stocks/${stock.id}/edit`);
  await page
    .getByRole('region', { name: 'Notifications' })
    .getByRole('button', { name: 'Undo', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Archive', exact: true })
  ).toBeEnabled();
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Archive', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Restore', exact: true })
  ).toBeEnabled();
  await page.getByRole('button', { name: 'Restore', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Archive', exact: true })
  ).toBeEnabled();
  await page
    .getByRole('region', { name: 'Notifications' })
    .getByRole('button', { name: 'Undo', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Restore', exact: true })
  ).toBeEnabled();
  const saved = filmStockSchema.parse(
    await (await page.request.get(`/api/admin/film-stocks/${stock.id}`)).json()
  );
  expect(saved).toMatchObject({
    name: stock.name,
    status: 'archived',
    version: 6,
  });
});

test('admin Edit requires saving or discarding the draft before changing status', async ({
  page,
  stock,
}) => {
  await page.goto(`/admin/film-stocks/${stock.id}/edit`);
  await page.getByLabel('Name', { exact: true }).fill('Unsaved name');
  await expect(
    page.getByRole('button', { name: 'Archive', exact: true })
  ).toBeDisabled();
  const unchanged = filmStockSchema.parse(
    await (await page.request.get(`/api/admin/film-stocks/${stock.id}`)).json()
  );
  expect(unchanged).toMatchObject({
    name: stock.name,
    status: 'active',
    version: 1,
  });
  await page
    .getByRole('button', { name: 'Discard changes', exact: true })
    .click();
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue(
    stock.name
  );
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Archive', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Restore', exact: true })
  ).toBeEnabled();
  await page.getByLabel('Name', { exact: true }).fill('Saved name');
  await expect(
    page.getByRole('button', { name: 'Restore', exact: true })
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page).toHaveURL('/admin/film-stocks');
  await page.goto(`/admin/film-stocks/${stock.id}/edit`);
  await page.getByRole('button', { name: 'Restore', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Archive', exact: true })
  ).toBeEnabled();
  const saved = filmStockSchema.parse(
    await (await page.request.get(`/api/admin/film-stocks/${stock.id}`)).json()
  );
  expect(saved).toMatchObject({
    name: 'Saved name',
    status: 'active',
    version: 4,
  });
});

test('admin Edit locks both writes while a status change is pending', async ({
  page,
  stock,
}) => {
  await page.goto(`/admin/film-stocks/${stock.id}/edit`);
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue(
    stock.name
  );
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  let writes = 0;
  await page.route(`**/api/admin/film-stocks/${stock.id}`, async (route) => {
    if (route.request().method() === 'PUT') {
      writes += 1;
      await pending;
    }
    await route.continue();
  });
  try {
    await page.getByRole('button', { name: 'Archive', exact: true }).click();
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Archive', exact: true })
      .click();
    await expect(
      page.getByRole('button', { name: 'Archive', exact: true })
    ).toBeDisabled();
    await expect(
      page.getByRole('button', { name: 'Save changes', exact: true })
    ).toBeDisabled();
    const before = filmStockSchema.parse(
      await (
        await page.request.get(`/api/admin/film-stocks/${stock.id}`)
      ).json()
    );
    expect(before.status).toBe('active');
  } finally {
    release();
  }
  await expect(
    page.getByRole('button', { name: 'Restore', exact: true })
  ).toBeEnabled();
  expect(writes).toBe(1);
});

test('admin Edit recovers an unconfirmed archive through Check again without another write', async ({
  page,
  stock,
}) => {
  await page.goto(`/admin/film-stocks/${stock.id}/edit`);
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue(
    stock.name
  );
  let failReads = false;
  let writes = 0;
  await page.route(`**/api/admin/film-stocks/${stock.id}`, async (route) => {
    if (route.request().method() === 'PUT') {
      writes += 1;
      const response = await route.fetch();
      expect(response.status()).toBe(200);
      failReads = true;
      await route.abort('failed');
    } else if (failReads) await route.abort('failed');
    else await route.continue();
  });
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Archive', exact: true })
    .click();
  const check = page
    .locator('form')
    .getByRole('button', { name: 'Check again', exact: true });
  await expect(check).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Archive', exact: true })
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Save changes', exact: true })
  ).toBeDisabled();
  failReads = false;
  await check.click();
  await expect(
    page.getByRole('button', { name: 'Restore', exact: true })
  ).toBeEnabled();
  const saved = filmStockSchema.parse(
    await (await page.request.get(`/api/admin/film-stocks/${stock.id}`)).json()
  );
  expect(saved).toMatchObject({
    name: stock.name,
    status: 'archived',
    version: 2,
  });
  expect(writes).toBe(1);
});

test('Undo preserves a draft and discarding it rebases the next save on the current version', async ({
  page,
  stock,
}) => {
  await page.goto(`/admin/film-stocks/${stock.id}/edit`);
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Archive', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Restore', exact: true })
  ).toBeEnabled();
  await page
    .getByLabel('Name', { exact: true })
    .fill('Draft kept through Undo');
  await expect(
    page.getByRole('button', { name: 'Restore', exact: true })
  ).toBeDisabled();
  await page
    .getByRole('region', { name: 'Notifications' })
    .getByRole('button', { name: 'Undo', exact: true })
    .click();
  await expect
    .poll(
      async () =>
        filmStockSchema.parse(
          await (
            await page.request.get(`/api/admin/film-stocks/${stock.id}`)
          ).json()
        ).status
    )
    .toBe('active');
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue(
    'Draft kept through Undo'
  );
  await page
    .getByRole('button', { name: 'Discard changes', exact: true })
    .click();
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue(
    stock.name
  );
  await page.getByLabel('Name', { exact: true }).fill('Saved after discard');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page).toHaveURL('/admin/film-stocks');
  const saved = filmStockSchema.parse(
    await (await page.request.get(`/api/admin/film-stocks/${stock.id}`)).json()
  );
  expect(saved).toMatchObject({
    name: 'Saved after discard',
    status: 'active',
    version: 4,
  });
});
