// cspell:disable -- Vietnamese text, which the en-US dictionary cannot check.
import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';

test('LG1: the film roll screens are in Vietnamese, and what was typed is not translated', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  // A film stock typed in English: its name stays as saved.
  await page.goto('/film/stocks/new');
  await page.getByLabel('Brand').fill('Kodak');
  await page.getByLabel('Name').fill('Gold 200');
  await page.getByLabel('Box ISO (optional)').fill('200');
  await page
    .getByRole('checkbox', { name: '135 (35 mm)', exact: true })
    .check();
  await page.getByRole('button', { name: 'Add film stock' }).click();
  await expect(page).toHaveURL(/\/film\/stocks\/[\w-]+\/edit$/);

  // No language is chosen on the account, so the cookie of the last choice decides.
  await page.context().addCookies([
    {
      name: 'roll_bound.language',
      value: 'vi',
      url: new URL(page.url()).origin,
    },
  ]);
  await page.goto('/film/rolls');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.getByRole('heading', { name: 'Cuộn phim' })).toBeVisible();
  await expect(page.getByText('Không có phim trong kho')).toBeVisible();

  await page.getByRole('button', { name: 'Thêm cuộn phim' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Thêm cuộn phim'
  );
  // Validation comes from the schema and is translated.
  await page.getByRole('button', { name: 'Thêm cuộn phim' }).click();
  await expect(page.getByText('Chọn một loại phim.')).toBeVisible();
  await expect(
    page.getByText('Chưa lưu. Hãy kiểm tra các trường được đánh dấu.')
  ).toBeVisible();

  await page.getByLabel('Loại phim').fill('Gold');
  await page.getByRole('option', { name: /Kodak Gold 200 \(/ }).click();
  await page.getByRole('button', { name: 'Thêm cuộn phim' }).click();
  await expect(page.getByRole('link', { name: /Kodak Gold 200/ })).toHaveCount(
    1
  );
  await expect(page.getByText('Trong kho').first()).toBeVisible();

  await page.getByRole('link', { name: /Kodak Gold 200/ }).click();
  await expect(page.getByText('Mua, hạn dùng và ghi chú')).toBeVisible();
  await expect(page.getByText('Lắp phim').first()).toBeVisible();
  await expect(page.getByText('Kodak Gold 200').first()).toBeVisible();
});
