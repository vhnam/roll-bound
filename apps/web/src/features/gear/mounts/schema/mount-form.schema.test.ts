import { describe, expect, it } from 'vitest';

import en from '#/i18n/messages/en.json';

import { mountFormSchema, toMountBody } from './mount-form.schema';

// A schema message is the key of its translation, so each one must exist.
const hasMessage = (key: string) =>
  key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node as Record<string, unknown> | undefined)?.[part],
      en
    ) !== undefined;

describe('mountFormSchema', () => {
  it('needs a name', () => {
    const result = mountFormSchema.safeParse({ name: '  ', description: '' });
    expect(result.success).toBe(false);
  });

  it('limits the description to 2,000 characters', () => {
    expect(
      mountFormSchema.safeParse({ name: 'M', description: 'x'.repeat(2001) })
        .success
    ).toBe(false);
  });
});

describe('mountFormSchema messages', () => {
  it('reports each problem as a translatable message key', () => {
    const result = mountFormSchema.safeParse({
      name: ' ',
      description: 'x'.repeat(2001),
    });
    const messages = result.error?.issues.map((issue) => issue.message) ?? [];

    expect(messages).toEqual(['mounts.nameRequired', 'mounts.descriptionMax']);
    expect(messages.every(hasMessage)).toBe(true);
  });
});

describe('toMountBody', () => {
  it('trims the name and sends a blank description as null', () => {
    expect(toMountBody({ name: ' Leica M ', description: ' \n' })).toEqual({
      name: 'Leica M',
      description: null,
    });
  });
});
