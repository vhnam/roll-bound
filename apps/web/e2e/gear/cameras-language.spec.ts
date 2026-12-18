// cspell:disable -- Vietnamese text, which the en-US dictionary cannot check.
import { expect, test } from '../auth/auth-fixtures';
import { addCamera } from './camera-actions';
import { signInTo } from './lens-actions';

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

test('LG1: the camera screens are in Vietnamese, and what was typed is not translated', async ({
  page,
}) => {
  await page.goto('/gear/cameras');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.getByRole('heading', { name: 'Máy ảnh' })).toBeVisible();
  await expect(page.getByText('Chưa có máy ảnh')).toBeVisible();

  await addCamera(page, { brand: 'Nikon', model: 'S2' });
  await page.reload();
  await expect(page.getByLabel('Tìm máy ảnh')).toBeVisible();
  // Catalog data, typed by the person, stays as saved.
  await expect(page.getByRole('link', { name: /Nikon S2/ })).toBeVisible();
  await expect(page.getByText('Ngàm S')).toBeVisible();

  await page.getByRole('button', { name: 'Thêm máy ảnh' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Thêm máy ảnh'
  );
  // Validation comes from the schema and is translated.
  await page.getByRole('button', { name: 'Thêm máy ảnh' }).click();
  await expect(page.getByText('Nhập hãng.')).toBeVisible();
  await expect(
    page.getByText('Chưa lưu. Hãy kiểm tra các trường được đánh dấu.')
  ).toBeVisible();

  // The built-in text of the date picker.
  await page
    .getByRole('button', { name: /Mua, tình trạng và ghi chú/ })
    .click();
  await page.getByLabel('Ngày mua').click();
  await expect(page.getByRole('button', { name: 'Hôm nay' })).toBeVisible();
});
