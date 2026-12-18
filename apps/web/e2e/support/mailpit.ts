import { expect, type APIRequestContext } from '@playwright/test';

import { e2eEnv } from './env';

const api = (path: string) => `${e2eEnv.MAILPIT_URL}/api/v1${path}`;
const toQuery = (to: string) => ({ query: `to:"${to}"` });

/** Waits for the newest mail sent to `to` and returns the first link in its text. */
export async function readLinkFromMail(
  request: APIRequestContext,
  to: string
): Promise<string> {
  let link = '';
  await expect(async () => {
    const search = await request.get(api('/search'), {
      params: { ...toQuery(to), limit: 1 },
    });
    const { messages } = await search.json();
    expect(messages).toHaveLength(1);
    const message = await request.get(api(`/message/${messages[0].ID}`));
    const { Text } = await message.json();
    link = Text.match(/https?:\/\/\S+/)[0];
  }).toPass({ timeout: 10_000 });
  return link;
}

/** Waits for the newest mail sent to `to` and returns its subject. */
export async function readSubjectFromMail(
  request: APIRequestContext,
  to: string
): Promise<string> {
  let subject = '';
  await expect(async () => {
    const search = await request.get(api('/search'), {
      params: { ...toQuery(to), limit: 1 },
    });
    const { messages } = await search.json();
    expect(messages).toHaveLength(1);
    subject = messages[0].Subject;
  }).toPass({ timeout: 10_000 });
  return subject;
}

export async function deleteMailsTo(request: APIRequestContext, to: string) {
  const res = await request.delete(api('/search'), { params: toQuery(to) });
  expect(res.ok()).toBe(true);
}
