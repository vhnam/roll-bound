import { describe, expect, it } from 'vitest';

import { resolveLanguage } from './resolve-language';

describe('resolveLanguage', () => {
  it('uses the account language before anything else', () => {
    expect(
      resolveLanguage({
        account: 'en',
        cookie: 'vi',
        acceptLanguage: 'vi-VN,vi;q=0.9',
      })
    ).toBe('en');
  });

  it('uses the browser cookie when signed out', () => {
    expect(resolveLanguage({ cookie: 'vi', acceptLanguage: 'en-US' })).toBe(
      'vi'
    );
  });

  it('ignores an unknown account language or cookie', () => {
    expect(
      resolveLanguage({
        account: 'fr',
        cookie: 'de',
        acceptLanguage: 'vi',
      })
    ).toBe('vi');
  });

  it('follows the browser: Vietnamese when it comes first among ours', () => {
    expect(resolveLanguage({ acceptLanguage: 'vi-VN,vi;q=0.9,en;q=0.8' })).toBe(
      'vi'
    );
    expect(resolveLanguage({ acceptLanguage: 'fr,vi;q=0.5,en;q=0.9' })).toBe(
      'en'
    );
    expect(resolveLanguage({ acceptLanguage: 'fr-FR,vi;q=0.4' })).toBe('vi');
  });

  it('falls back to English', () => {
    expect(resolveLanguage({})).toBe('en');
    expect(resolveLanguage({ acceptLanguage: 'fr-FR,de;q=0.8' })).toBe('en');
    expect(resolveLanguage({ acceptLanguage: '*' })).toBe('en');
  });
});
