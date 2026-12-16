import { describe, expect, it } from 'vitest';

import { httpsUrl, optionalHttpsUrl } from './write.schema';

describe('https addresses', () => {
  it('accepts an https address, trimmed', () => {
    expect(httpsUrl().parse(' https://example.com/lab ')).toBe(
      'https://example.com/lab'
    );
    expect(optionalHttpsUrl().parse('https://example.com')).toBe(
      'https://example.com'
    );
  });

  it('refuses whitespace and control characters inside the address', () => {
    for (const value of [
      'https://example.com/\nhttps://other.com',
      'https://example.com/film lab',
      'https://example.com/\tlab',
      'https://example.com/\u0000',
    ]) {
      expect(httpsUrl().safeParse(value).success).toBe(false);
      expect(optionalHttpsUrl().safeParse(value).success).toBe(false);
    }
  });
});
