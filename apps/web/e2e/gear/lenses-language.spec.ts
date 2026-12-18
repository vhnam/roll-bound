// cspell:disable -- Vietnamese text, which the en-US dictionary cannot check.
import { expect, test } from '../auth/auth-fixtures';
import { addLens, signInTo } from './lens-actions';

test.beforeEach(async ({ page, registeredUser }) => {
  await signInTo(page, registeredUser);
  // No language is chosen on the account, so the cookie of the last choice decides.
  await page.context().addCookies([
    {
      name: 'roll_bound.language',
      value: 'vi',
      url: new URL(page.url()).origin,
    },
  ]);
});

test('LG1: the lens screens are in Vietnamese, and what was typed is not translated', async ({
  page,
}) => {
  await page.goto('/gear/lenses');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.getByRole('heading', { name: 'Ống kính' })).toBeVisible();
  await expect(page.getByText('Chưa có ống kính')).toBeVisible();

  await addLens(page, { brand: 'Nikon', model: 'Nikkor 50mm' });
  await page.reload();
  await expect(page.getByLabel('Tìm ống kính')).toBeVisible();
  // Catalog data, typed by the person, stays as saved; the mount is unknown.
  await expect(
    page.getByRole('link', { name: /Nikon Nikkor 50mm/ })
  ).toBeVisible();
  await expect(page.getByText('Ngàm không rõ')).toBeVisible();

  await page.getByRole('button', { name: 'Thêm ống kính' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Thêm ống kính'
  );
  // Validation comes from the schema and is translated.
  await page.getByRole('button', { name: 'Thêm ống kính' }).click();
  await expect(page.getByText('Nhập hãng.')).toBeVisible();
  await expect(
    page.getByText('Chưa lưu. Hãy kiểm tra các trường được đánh dấu.')
  ).toBeVisible();
});

test('LG2: the lens details are in Vietnamese', async ({ page }) => {
  await addLens(page, { brand: 'Nikon', model: 'Nikkor 50mm' });
  await page.goto('/gear/lenses');
  await page.getByRole('link', { name: /Nikon Nikkor 50mm/ }).click();
  await expect(page.getByText('Thông số', { exact: true })).toBeVisible();
  await expect(page.getByText('Sở hữu và tình trạng')).toBeVisible();
  await expect(page.getByText('Nikon Nikkor 50mm').first()).toBeVisible();
});
