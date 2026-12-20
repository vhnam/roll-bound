// cspell:disable -- Vietnamese text, which the en-US dictionary cannot check.
import type { Page } from '@playwright/test';

import { signIn } from '../auth/auth-actions';
import { expect, test } from '../auth/auth-fixtures';
import { addCamera } from '../gear/camera-actions';
import { signInTo } from '../gear/lens-actions';
import { setAccountLanguage } from '../support/api';
import { addRolls, addStock } from './home-actions';

const region = (page: Page, name: string) => page.getByRole('region', { name });

/** The count link of a status: its name is the status and the number. */
const count = (page: Page, status: string, rolls: number) =>
  page.getByRole('main').getByRole('link', { name: `${status} ${rolls}` });

test('guides setup in the chosen language, with the same progress', async ({
  page,
  registeredUser,
  browser,
}) => {
  await signInTo(page, registeredUser);
  await addCamera(page);
  await setAccountLanguage(page, 'vi');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');

  const check = async (view: Page) => {
    const guidance = region(view, 'Bắt đầu');
    await expect(guidance).toContainText('Ba bước để lắp cuộn phim đầu tiên.');
    const step = (title: string) =>
      // A step's text starts with its title; its button may repeat another's.
      guidance
        .getByRole('listitem')
        .filter({ hasText: new RegExp(`^${title}`) });
    await expect(step('Thêm máy ảnh')).toContainText('Đã xong');
    await expect(
      step('Thêm cuộn phim').getByRole('button', { name: 'Thêm cuộn phim' })
    ).toBeVisible();
    // No roll yet, so loading starts with adding one.
    await expect(
      step('Lắp phim').getByRole('button', { name: 'Thêm cuộn phim' })
    ).toBeVisible();
    await expect(guidance.getByRole('button', { name: 'Ẩn' })).toBeVisible();
    await expect(view.getByText('Chưa có cuộn phim nào')).toBeVisible();
  };
  await check(page);

  // Another browser, set to English: the account's language wins.
  const context = await browser.newContext({ locale: 'en-US' });
  const other = await context.newPage();
  await other.goto(new URL('/auth/sign-in', page.url()).href);
  await signIn(other, registeredUser.email, registeredUser.password);
  await other.waitForURL((url) => !url.pathname.startsWith('/auth'));
  await other.goto(new URL('/', page.url()).href);
  await expect(other.locator('html')).toHaveAttribute('lang', 'vi');
  await check(other);
  await context.close();

  // One roll: the step goes straight to it, in either language.
  const [roll] = await addRolls(page, await addStock(page), 'inStock');
  await page.reload();
  await region(page, 'Bắt đầu')
    .getByRole('button', { name: 'Lắp phim' })
    .click();
  await expect(page).toHaveURL(`/film/rolls/${roll!.id}`);
  await setAccountLanguage(page, 'en');
  await page.goto('/');
  await expect(
    region(page, 'Get started').getByRole('button', { name: 'Load roll' })
  ).toBeVisible();
});

test('shows the dashboard in both languages, with the same groups and links', async ({
  page,
  registeredUser,
  browser,
}) => {
  await signInTo(page, registeredUser);
  const stock = await addStock(page);
  const camera = await addCamera(page);
  const [loaded] = await addRolls(page, stock, 'loaded', 1, {
    shootingIso: 800,
    loading: {
      cameraId: camera.id,
      loadedDate: null,
      unloadedDate: null,
      exposedFrames: null,
      shootingNotes: null,
    },
  });
  // Over a thousand days ago, so the count needs the language's separator.
  const [atLab] = await addRolls(page, stock, 'sentToLab', 1, {
    submissionDate: '2020-01-01',
  });
  const [unknown] = await addRolls(page, stock, 'sentToLab');
  // Next month is always inside the warning period.
  const soon = new Date();
  soon.setMonth(soon.getMonth() + 1, 1);
  const expiryYear = soon.getFullYear();
  const expiryMonth = soon.getMonth() + 1;
  const expiry = `${String(expiryMonth).padStart(2, '0')}/${expiryYear}`;
  await addRolls(page, stock, 'inStock', 2, { expiryYear, expiryMonth });

  const views = {
    en: {
      loaded: 'Loaded',
      sent: 'Sent to lab',
      iso: 'ISO 800',
      days: /\b\d,\d{3} days since submission/,
      noLab: 'Lab not recorded',
      noDate: 'Submission date not recorded',
      expiring: 'Shoot first',
      group: `2 rolls · earliest expiry ${expiry}`,
      inStock: 'In stock',
    },
    vi: {
      loaded: 'Đã lắp',
      sent: 'Đã gửi lab',
      iso: 'ISO chụp 800',
      days: /Đã gửi \d\.\d{3} ngày/,
      noLab: 'Chưa ghi nhận lab',
      noDate: 'Chưa ghi nhận ngày gửi',
      expiring: 'Nên chụp trước',
      group: `2 cuộn · hạn sớm nhất ${expiry}`,
      inStock: 'Trong kho',
    },
  };

  // The groups, their members and where their links lead.
  const check = async (view: Page, language: 'en' | 'vi') => {
    const text = views[language];
    await view.goto('/');
    await view.reload();
    await expect(view.locator('html')).toHaveAttribute('lang', language);

    await expect(count(view, text.inStock, 2)).toBeVisible();
    await expect(count(view, text.loaded, 1)).toBeVisible();
    await expect(count(view, text.sent, 2)).toBeVisible();

    const inCamera = region(view, text.loaded).getByRole('listitem');
    await expect(inCamera).toHaveCount(1);
    for (const value of [
      'Kodak Gold · 135',
      loaded!.shortId,
      'Nikon S2',
      text.iso,
    ])
      await expect(inCamera).toContainText(value);

    const sent = region(view, text.sent).getByRole('listitem');
    await expect(sent).toHaveCount(2);
    await expect(sent.filter({ hasText: atLab!.shortId })).toContainText(
      text.days
    );
    for (const value of [text.noLab, text.noDate])
      await expect(sent.filter({ hasText: unknown!.shortId })).toContainText(
        value
      );

    await region(view, text.expiring)
      .getByRole('link', { name: /Kodak Gold · 135/ })
      .filter({ hasText: text.group })
      .click();
    await expect(view).toHaveURL(
      `/film/rolls?stock=${stock}&format=135&expiry=expiresSoon`
    );
    await view.goto('/');
    await count(view, text.sent, 2).click();
    await expect(view).toHaveURL('/film/rolls?status=sentToLab');
  };

  for (const language of ['vi', 'en', 'vi'] as const) {
    await setAccountLanguage(page, language);
    await check(page, language);
  }

  // Another browser, set to English: the account's language wins.
  const context = await browser.newContext({
    baseURL: new URL(page.url()).origin,
    locale: 'en-US',
  });
  const other = await context.newPage();
  await other.goto('/auth/sign-in');
  await signIn(other, registeredUser.email, registeredUser.password);
  await other.waitForURL((url) => !url.pathname.startsWith('/auth'));
  await check(other, 'vi');
  await context.close();
});

test('reports failed reads and retries in Vietnamese', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  await setAccountLanguage(page, 'vi');
  for (const [path, message] of [
    ['**/api/film-rolls', 'Không tải được các cuộn phim.'],
    ['**/api/gear/cameras', 'Không tải được danh sách máy ảnh.'],
  ] as const) {
    await page.route(path, (route) => route.fulfill({ status: 500, json: {} }));
    await page.goto('/');
    await expect(page.getByText(message)).toBeVisible();
    await page.unroute(path);
    await page.getByRole('button', { name: 'Thử lại' }).click();
    await expect(region(page, 'Bắt đầu')).toBeVisible();
    await expect(page.getByText(message)).toHaveCount(0);
  }
});
