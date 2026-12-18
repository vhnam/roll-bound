import type { Page, Route } from '@playwright/test';

import { expect, test } from '../auth/auth-fixtures';
import { addCamera, mountNamed } from './camera-actions';
import { signInTo } from './lens-actions';

test.beforeEach(async ({ page, registeredUser }) => {
  await signInTo(page, registeredUser);
});

async function choose(page: Page, label: string, option: string | RegExp) {
  await page.getByLabel(label, { exact: true }).click();
  await page.getByRole('option', { name: option }).click();
}

test('gear notes expose only the four allowed formatting controls', async ({
  page,
}) => {
  await page.goto('/gear/cameras/new');
  await page
    .getByRole('button', { name: /Purchase, condition and notes/ })
    .click();
  const formatting = page.getByRole('group', { name: 'Formatting' });
  await expect(formatting.getByRole('button')).toHaveCount(4);
  for (const name of ['Bold', 'Italic', 'Bullet list', 'Numbered list']) {
    await expect(formatting.getByRole('button', { name })).toBeVisible();
  }
});

test('Tab leaves a bulleted note instead of indenting its list', async ({
  page,
}) => {
  await page.goto('/gear/cameras/new');
  await page
    .getByRole('button', { name: /Purchase, condition and notes/ })
    .click();
  const notes = page.getByRole('textbox', { name: 'Notes' });
  await page.getByRole('button', { name: 'Bullet list' }).click();
  await notes.focus();
  await notes.pressSequentially('First item');
  await notes.press('Enter');
  await notes.pressSequentially('Second item');
  await notes.press('Tab');
  await expect(notes).not.toBeFocused();
  await expect(notes.getByRole('listitem')).toHaveCount(2);
});

test('mount validation is linked to its input', async ({ page }) => {
  await page.goto('/gear/cameras/new');
  await page.getByLabel('Brand').fill('Nikon');
  await page.getByLabel('Model').fill('Unreadable mount test');
  await page.getByLabel('Interchangeable lens').check();
  await page.getByRole('button', { name: 'Add camera' }).click();

  const mount = page.getByRole('combobox', { name: 'Mount' });
  await expect(mount).toHaveAttribute('aria-invalid', 'true');
  // cspell:disable-next-line
  const descriptionIds = await mount.getAttribute('aria-describedby');
  expect(descriptionIds).toContain('mountId-error');
  await expect(page.locator('#mountId-error')).toBeVisible();
});

test('shutter speed suggestions and Undo restore removed speeds', async ({
  page,
}) => {
  await page.goto('/gear/cameras/new');
  await page.getByRole('button', { name: /Shutter speeds/ }).click();
  await choose(page, 'Slowest speed', '1s');
  await choose(page, 'Fastest speed', '1/1000');

  const speeds = page.getByRole('list', { name: 'Recorded speeds' });
  await speeds.getByRole('button', { name: 'Remove 1/2', exact: true }).click();
  await page.getByLabel('Add a speed').fill('1/2');
  await expect(
    page.getByRole('option', { name: '1/2', exact: true })
  ).toBeVisible();
  await page.getByRole('option', { name: '1/2', exact: true }).click();
  await speeds.getByRole('button', { name: 'Remove 1/2', exact: true }).click();

  await page.getByRole('button', { name: 'Reset' }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(
    speeds.getByRole('button', { name: 'Remove 1/2', exact: true })
  ).toHaveCount(0);
});

test('returning from Add restores the list scroll position', async ({
  page,
}) => {
  for (let index = 0; index < 16; index += 1) {
    await addCamera(page, { model: `Scroll body ${index}` });
  }
  await page.goto('/gear/cameras');
  await page.evaluate(() => window.scrollTo(0, 400));
  const before = await page.evaluate(() => window.scrollY);
  await page
    .locator('#add-camera')
    .evaluate((element: HTMLAnchorElement) => element.click());
  await page
    .getByRole('navigation', { name: 'breadcrumb' })
    .getByRole('link', { name: 'Cameras' })
    .click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(before);
});

test('Edit shows cached values, then refreshes them while the form is clean', async ({
  page,
}) => {
  const camera = await addCamera(page);
  await page.goto(`/gear/cameras/${camera.id}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  const response = await page.request.get(`/api/gear/cameras/${camera.id}`);
  const saved = await response.json();
  let releaseRead = () => {};
  let readStarted = () => {};
  const held = new Promise<void>((resolve) => {
    releaseRead = resolve;
  });
  const started = new Promise<void>((resolve) => {
    readStarted = resolve;
  });
  await page.route(`**/api/gear/cameras/${camera.id}`, async (route: Route) => {
    if (route.request().method() !== 'GET') return route.continue();
    readStarted();
    await held;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ...saved,
        model: 'Fresh model',
        version: saved.version + 1,
      }),
    });
  });

  await page.getByRole('link', { name: 'Edit' }).click();
  await started;
  const model = page.getByLabel('Model');
  await expect(model).toHaveValue(camera.model);
  releaseRead();
  await expect(model).toHaveValue('Fresh model');
});

test('sidebar navigation focuses the camera list heading', async ({ page }) => {
  await page.goto('/gear/cameras');
  await page.locator('a[href="/gear/lenses"]').first().click();
  await page.locator('a[href="/gear/cameras"]').first().click();
  await expect(page.getByRole('heading', { name: 'Cameras' })).toBeFocused();
});

test('Edit returns to the list with the updated item focused', async ({
  page,
}) => {
  const camera = await addCamera(page);
  const title = `${camera.brand} ${camera.model}`;
  await page.goto('/gear/cameras');
  await page.getByRole('button', { name: `Actions for ${title}` }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await page.getByLabel('Model').fill('Updated focus body');
  await page.getByRole('button', { name: 'Save changes' }).click();
  // Saving opens the details screen (spec-gears-management AC16); go back from there.
  await expect(page).toHaveURL(new RegExp(`/gear/cameras/${camera.id}$`));
  await expect(
    page.getByRole('heading', {
      name: `${camera.brand} Updated focus body`,
      exact: true,
    })
  ).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/gear\/cameras(?:\?|$)/);
  await expect(
    page.getByRole('link', {
      name: `${camera.brand} Updated focus body`,
    })
  ).toBeFocused();
});

test('row action after an unconfirmed deletion omits another-device wording', async ({
  page,
}) => {
  const camera = await addCamera(page);
  const title = `${camera.brand} ${camera.model}`;
  await page.goto('/gear/cameras');
  let firstDelete = true;
  let rowActionStarted = false;
  await page.route(
    `**/api/gear/cameras/${camera.id}**`,
    async (route: Route) => {
      const method = route.request().method();
      if (method === 'DELETE' && firstDelete) {
        firstDelete = false;
        await route.abort();
      } else if (method === 'PUT' && rowActionStarted) {
        await route.fulfill({
          status: 404,
          json: { code: 'NOT_FOUND', message: 'Not found' },
        });
      } else if (method === 'GET' && rowActionStarted) {
        await route.fulfill({
          status: 404,
          json: { code: 'NOT_FOUND', message: 'Not found' },
        });
      } else {
        await route.continue();
      }
    }
  );

  await page.getByRole('button', { name: `Actions for ${title}` }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(
    page.getByText(/Couldn't confirm whether .* was deleted/)
  ).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByText('Deletion not confirmed')).toBeVisible();

  rowActionStarted = true;
  await page.getByRole('button', { name: `Favorite, ${title}` }).click();
  await expect(page.getByText(`${title} was deleted.`)).toBeVisible();
  await expect(
    page.getByText(`${title} was deleted on another device.`)
  ).toHaveCount(0);
});

test('Mount filter narrows camera rows', async ({ page }) => {
  await addCamera(page, { brand: 'Nikon', model: 'S mount body' });
  const hasselblad = await mountNamed(page, 'Hasselblad V');
  await addCamera(page, {
    brand: 'Hasselblad',
    model: '500C/M',
    format: '120',
    mountId: hasselblad.id,
  });
  await page.goto('/gear/cameras');
  await page.getByRole('combobox', { name: 'Mount: All' }).click();
  await page.getByRole('option', { name: 'Hasselblad V' }).click();

  await expect(
    page.getByRole('link', { name: 'Hasselblad 500C/M' })
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Nikon S mount body' })
  ).toBeHidden();
});

test('an unreadable row disables its actions menu', async ({ page }) => {
  const camera = await addCamera(page);
  await page.goto('/gear/cameras');
  await page.route(`**/api/gear/cameras/${camera.id}`, async (route: Route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({ status: 503, body: '{}' });
      return;
    }
    if (route.request().method() !== 'GET') {
      await route.fulfill({ status: 500, body: '{}' });
      return;
    }
    await route.continue();
  });

  await page.getByRole('button', { name: 'Favorite, Nikon S2' }).click();
  await expect(page.getByText('Change not confirmed')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Actions for Nikon S2' })
  ).toBeDisabled();
});
