import { describe, expect, it } from 'vitest';

import en from '#/i18n/messages/en.json';

import { forgotPasswordFormSchema } from './forgot-password-form.schema';
import { signInFormSchema } from './sign-in-form.schema';
import { signUpFormSchema } from './sign-up-form.schema';

// A schema message is the key of its translation, so each one must exist.
const hasMessage = (key: string) =>
  key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node as Record<string, unknown> | undefined)?.[part],
      en
    ) !== undefined;

const messagesOf = (result: {
  error?: { issues: { message: string }[] };
}): string[] => result.error?.issues.map((issue) => issue.message) ?? [];

describe('signed-out form schemas', () => {
  it('report each sign-up problem as a translatable message key', () => {
    const messages = messagesOf(
      signUpFormSchema.safeParse({
        name: ' ',
        email: 'nope',
        password: 'short',
        confirmPassword: 'other',
      })
    );

    expect(messages).toEqual(
      expect.arrayContaining([
        'auth.validation.nameRequired',
        'auth.validation.emailInvalid',
        'validation.passwordMin',
        'validation.passwordsDiffer',
      ])
    );
    expect(messages.every(hasMessage)).toBe(true);
  });

  it('report each sign-in problem as a translatable message key', () => {
    const messages = messagesOf(
      signInFormSchema.safeParse({ email: 'nope', password: '' })
    );

    expect(messages).toEqual(
      expect.arrayContaining([
        'auth.validation.emailInvalid',
        'auth.validation.passwordRequired',
      ])
    );
    expect(messages.every(hasMessage)).toBe(true);
  });

  it('report an invalid forgot-password email as a translatable message key', () => {
    const messages = messagesOf(
      forgotPasswordFormSchema.safeParse({ email: 'nope' })
    );

    expect(messages).toEqual(['auth.validation.emailInvalid']);
    expect(hasMessage(messages[0] ?? '')).toBe(true);
  });
});
