import { describe, expect, it } from 'vitest';

import { apertureTooWideReason, FIELD_REASONS } from '@roll-bound/contracts';

import messages from '#/i18n/messages/en.json';

import { reasonKey } from './api-reason';

function has(key: string) {
  return (
    key
      .split('.')
      .reduce<unknown>((node, part) => (node as never)?.[part], messages) !==
    undefined
  );
}

describe('reasonKey', () => {
  it('translates every reason the contracts define', () => {
    for (const reason of Object.values(FIELD_REASONS)) {
      const key = reasonKey(reason);
      expect(key).not.toBe('validation.invalidField');
      expect(has(key)).toBe(true);
    }
    expect(reasonKey(apertureTooWideReason(1.4))).toBe(
      'gear.validation.apertureTooWide:1.4'
    );
  });

  it('names the translation of a reason the api gives in English', () => {
    expect(reasonKey('Enter an amount such as 120 or 120.50.')).toBe(
      'gear.validation.amountFormat'
    );
    expect(reasonKey("The purchase date can't be in the future.")).toBe(
      'gear.validation.purchaseDateFuture'
    );
  });

  it('names the translation of a removed mount', () => {
    expect(reasonKey('This mount was removed. Choose another.')).toBe(
      'lenses.validation.mountRemoved'
    );
  });

  it('falls back to a general message for a reason it does not know', () => {
    expect(reasonKey('Too small: expected string to have >=1 characters')).toBe(
      'validation.invalidField'
    );
  });
});
