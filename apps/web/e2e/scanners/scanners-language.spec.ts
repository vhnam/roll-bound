import en from '#/i18n/messages/en.json' with { type: 'json' };
import vi from '#/i18n/messages/vi.json' with { type: 'json' };

import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';
import { setAccountLanguage } from '../support/api';

for (const { language, later, messages } of [
  { language: 'en', later: 'vi', messages: en },
  { language: 'vi', later: 'en', messages: vi },
] as const) {
  const scanners = messages.scanners;
  const after = later === 'en' ? en : vi;

  test(`LGS1: a scanner saved and found in ${language} is kept in ${later}`, async ({
    page,
    registeredUser,
  }) => {
    await signInTo(page, registeredUser);
    await setAccountLanguage(page, language);
    await page.goto('/film/scanners?source=mine');
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await page.getByRole('button', { name: scanners.add }).click();
    await expect(page).toHaveURL(/\/film\/scanners\/new$/);
    await page.getByRole('button', { name: scanners.add }).click();
    await expect(page.getByText(scanners.nameRequired)).toBeVisible();
    // A model name is saved and shown as typed.
    await page
      .getByLabel(scanners.name, { exact: true })
      .fill('Noritsu HS-1800');
    await page.getByRole('button', { name: scanners.add }).click();
    await expect(page).toHaveURL(/\/film\/scanners$/);

    await page.goto('/film/scanners?source=mine');
    await page.getByLabel(scanners.searchLabel).fill('noritsu');
    await page
      .getByRole('button', { name: messages.list.search, exact: true })
      .click();
    const row = page.getByRole('row', { name: /Noritsu HS-1800/ });
    await expect(row).toContainText(scanners.mine);
    await row
      .getByRole('button', {
        name: scanners.actionsFor.replace('{name}', 'Noritsu HS-1800'),
      })
      .click();
    await page.getByRole('menuitem', { name: scanners.archive }).click();
    await expect(row).toHaveCount(0);
    await page.getByRole('button', { name: messages.ui.undo }).click();
    await expect(row).toBeVisible();

    await setAccountLanguage(page, later);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', later);
    await expect(row).toContainText(after.scanners.mine);
  });
}
