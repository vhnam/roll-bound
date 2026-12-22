import type { Page } from '@playwright/test';

import { expect } from '../auth/auth-fixtures';

/** Writes through the web app's api proxy, as the signed-in user. */
export async function write<Result>(
  page: Page,
  path: string,
  data: object,
  method: 'POST' | 'PUT' | 'DELETE' = 'POST'
) {
  const response = await page.request.fetch(path, {
    method,
    // The proxy refuses writes whose Origin is not the web app.
    headers: { Origin: new URL(page.url()).origin },
    data,
  });
  expect(response.ok(), await response.text()).toBe(true);
  return (await response.json()) as Result;
}

/** Reads through the web app's api proxy, as the signed-in user. */
export async function read<Result>(page: Page, path: string) {
  const response = await page.request.get(path);
  expect(response.ok(), await response.text()).toBe(true);
  return (await response.json()) as Result;
}

/** Saved on the account. The answer has no body, so `write` cannot be used. */
export async function setAccountLanguage(page: Page, language: 'en' | 'vi') {
  const response = await page.request.put('/api/account/language', {
    headers: { Origin: new URL(page.url()).origin },
    data: { language },
  });
  expect(response.ok(), await response.text()).toBe(true);
}
