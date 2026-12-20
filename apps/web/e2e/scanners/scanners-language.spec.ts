// cspell:disable -- Vietnamese text, which the en-US dictionary cannot check.
import type { Page } from '@playwright/test';

import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';

async function speak(page: Page, language: 'en' | 'vi') {
  // Answers without a body, so `write` does not fit.
  const response = await page.request.put('/api/account/language', {
    headers: { Origin: new URL(page.url()).origin },
    data: { language },
  });
  expect(response.ok()).toBe(true);
}

test('LGS1: scanners are added, found and archived in Vietnamese, and kept in English', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await speak(page, 'vi');
  await page.goto('/film/scanners?source=mine');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await page.getByRole('button', { name: 'Thêm máy scan' }).click();
  await expect(page).toHaveURL(/\/film\/scanners\/new$/);
  await page.getByRole('button', { name: 'Thêm máy scan' }).click();
  await expect(page.getByText('Nhập tên.')).toBeVisible();
  // A model name typed in English is saved and shown as typed.
  await page.getByLabel('Tên', { exact: true }).fill('Noritsu HS-1800');
  await page.getByRole('button', { name: 'Thêm máy scan' }).click();
  await expect(page).toHaveURL(/\/film\/scanners$/);

  await page.goto('/film/scanners?source=mine');
  await page.getByLabel('Tìm máy scan').fill('noritsu');
  await page.getByRole('button', { name: 'Tìm', exact: true }).click();
  const row = page.getByRole('row', { name: /Noritsu HS-1800/ });
  await expect(row).toContainText('Của tôi');
  await row
    .getByRole('button', { name: 'Thao tác cho Noritsu HS-1800' })
    .click();
  await page.getByRole('menuitem', { name: 'Lưu trữ' }).click();
  await expect(row).toHaveCount(0);
  await page.getByRole('button', { name: 'Hoàn tác' }).click();
  await expect(row).toBeVisible();

  await speak(page, 'en');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(row).toContainText('Mine');
});
