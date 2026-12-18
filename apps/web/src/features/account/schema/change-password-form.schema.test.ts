import { describe, expect, it } from 'vitest';

import en from '#/i18n/messages/en.json';

import { changePasswordFormSchema } from './change-password-form.schema';

// A schema message is the key of its translation, so each one must exist.
const hasMessage = (key: string) =>
  key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node as Record<string, unknown> | undefined)?.[part],
      en
    ) !== undefined;

describe('changePasswordFormSchema', () => {
  it('reports each problem as a translatable message key', () => {
    const result = changePasswordFormSchema.safeParse({
      currentPassword: '',
      password: 'short',
      confirmPassword: 'other',
    });
    const messages = result.error?.issues.map((issue) => issue.message) ?? [];

    expect(messages).toEqual(
      expect.arrayContaining([
        'validation.currentPasswordRequired',
        'validation.passwordMin',
        'validation.passwordsDiffer',
      ])
    );
    expect(messages.every(hasMessage)).toBe(true);
  });

  it('accepts a valid change', () => {
    expect(
      changePasswordFormSchema.safeParse({
        currentPassword: 'old-password',
        password: 'new-password',
        confirmPassword: 'new-password',
      }).success
    ).toBe(true);
  });
});
