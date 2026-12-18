import { describe, expect, it } from 'vitest';

import { reasonKey } from './api-reason';

describe('reasonKey', () => {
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
