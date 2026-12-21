import { randomUUID } from 'node:crypto';

import type { FilmRoll } from '@roll-bound/contracts';

import en from '#/i18n/messages/en.json' with { type: 'json' };
import vi from '#/i18n/messages/vi.json' with { type: 'json' };

import { expect, test } from '../auth/auth-fixtures';
import { read, write } from '../support/api';

// Release check (MVP 14): one photographer's first roll, from signup to scan history, in each language.
for (const [language, text] of Object.entries({ en, vi })) {
  test.describe(`first roll journey in ${language}`, () => {
    // The browser's own language, with no saved choice yet.
    test.use({ locale: language === 'vi' ? 'vi-VN' : 'en-US' });

    test('from signup to scan history', async ({ page, user }) => {
      test.setTimeout(120_000);
      const rolls = text.filmRolls;
      const status = text.labels.rollStatus;
      const button = (name: string) =>
        page.getByRole('button', { name, exact: true });
      const choose = async (field: string, option: string) => {
        await page.getByRole('combobox', { name: field, exact: true }).click();
        await page.getByRole('option', { name: option, exact: true }).click();
      };
      const stock = 'Kodak Portra 400';

      // The same roll on Home (counts), in inventory (row) and in details.
      let rollId = '';
      const saved = () => read<FilmRoll>(page, `/api/film-rolls/${rollId}`);
      // `where`: the camera or lab that Home's group and the inventory row show.
      const seenEverywhere = async (label: string, where?: string) => {
        await page.goto('/');
        const counts = (name: string) =>
          page.getByRole('main').getByRole('link', { name });
        if (label === status.developed) {
          // Developed is no active group: Home still renders, with every count at 0.
          for (const active of [
            status.inStock,
            status.loaded,
            status.exposed,
            status.sentToLab,
          ])
            await expect(counts(`${active} 0`)).toBeVisible();
        } else {
          await expect(counts(`${label} 1`)).toBeVisible();
          if (where)
            await expect(
              page.getByRole('region', { name: label, exact: true })
            ).toContainText(where);
        }
        await page.goto('/film/rolls?status=all');
        const row = page.getByRole('row').filter({ hasText: stock });
        await expect(row).toHaveCount(1);
        await expect(row).toContainText(label);
        if (where) await expect(row).toContainText(where);
        await row.getByRole('link', { name: new RegExp(stock) }).click();
        await expect(page).toHaveURL(new RegExp(`/film/rolls/${rollId}$`));
      };

      // Sign up.
      await page.goto('/auth/sign-up');
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await page.waitForLoadState('networkidle');
      const signUp = text.auth.signUp;
      await page.getByLabel(signUp.name, { exact: true }).fill(user.name);
      await page.getByLabel(signUp.email, { exact: true }).fill(user.email);
      await page
        .getByLabel(signUp.password, { exact: true })
        .fill(user.password);
      await page
        .getByLabel(signUp.confirmPassword, { exact: true })
        .fill(user.password);
      await button(signUp.submit).click();
      await page.waitForURL((url) => !url.pathname.startsWith('/auth'));

      // A catalog stock becomes a roll in stock.
      await page.goto('/film/rolls/new');
      await page.getByLabel(rolls.form.filmStock).fill('Portra 400');
      await page.getByRole('option', { name: /Kodak Portra 400/ }).click();
      await choose(rolls.form.format, text.common.filmFormat['35mm']);
      await button(rolls.form.addTitle).click();
      await page.getByRole('link', { name: /Kodak Portra 400/ }).click();
      await expect(page).toHaveURL(/\/film\/rolls\/[0-9a-f-]{36}$/);
      rollId = page.url().split('/').at(-1)!;
      await seenEverywhere(status.inStock);

      // Add the camera, with a mount, from the loading draft.
      await button(rolls.loading.load).click();
      await choose(rolls.loading.camera, rolls.loading.addCamera);
      await page.getByLabel(text.cameras.form.brand).fill('Pentax');
      await page.getByLabel(text.cameras.form.model).fill('K1000');
      await choose(text.cameras.form.format, text.common.filmFormat['35mm']);
      await page
        .getByRole('radio', { name: text.cameras.lensType.interchangeable })
        .click();
      const mount = page.getByRole('combobox', {
        name: text.cameras.lensFields.mount,
        exact: true,
      });
      await mount.click();
      await page.getByRole('option', { name: 'Pentax K', exact: true }).click();
      await button(text.cameras.form.addTitle).click();
      await expect(
        page.getByRole('combobox', { name: rolls.loading.camera, exact: true })
      ).toContainText('Pentax K1000');
      await button(rolls.loading.saveLoading).click();
      await expect.poll(async () => (await saved()).status).toBe('loaded');
      await seenEverywhere(status.loaded, 'Pentax K1000');
      await expect(page.getByText('Pentax K1000').first()).toBeVisible();

      // Unload, send to a lab, scan.
      await button(rolls.loading.unload).click();
      await page.getByLabel(rolls.loading.exposedFrames).fill('36');
      await button(rolls.loading.saveUnloading).click();
      await expect.poll(async () => (await saved()).status).toBe('exposed');
      await seenEverywhere(status.exposed);

      await write(page, '/api/labs', { id: randomUUID(), name: 'Journey lab' });
      await page.reload();
      await button(rolls.development.sendToLab).click();
      await choose(rolls.form.developmentBy, rolls.form.providerLab);
      await page.getByLabel(rolls.form.lab, { exact: true }).click();
      await page.getByRole('option', { name: /Journey lab/ }).click();
      await button(rolls.development.saveAsSent).click();
      await expect.poll(async () => (await saved()).status).toBe('sentToLab');
      await seenEverywhere(status.sentToLab, 'Journey lab');
      await expect(page.getByText('Journey lab').first()).toBeVisible();

      await button(rolls.scans.add).click();
      await choose(rolls.scans.method, text.labels.scanMethod.camera);
      await choose(rolls.scans.scannedBy, rolls.scans.providerSelf);
      await button(rolls.scans.save).click();
      await expect.poll(async () => (await saved()).scans).toHaveLength(1);

      // Developed: it leaves the active groups on Home and stays in inventory with its history.
      await button(rolls.development.markDeveloped).click();
      await choose(rolls.form.process, text.labels.process['C-41']);
      await button(rolls.development.saveAsDeveloped).click();
      await expect.poll(async () => (await saved()).status).toBe('developed');
      await seenEverywhere(status.developed);
      await expect(page.getByText(rolls.details.scans).first()).toBeVisible();
      await page.reload();
      expect(await saved()).toMatchObject({
        status: 'developed',
        scans: [{ method: 'camera', selfScanned: true }],
      });
    });
  });
}
