import { describe, expect, it } from 'vitest';

import { mountFormSchema, toMountBody } from './mount-form.schema';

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

describe('toMountBody', () => {
  it('trims the name and sends a blank description as null', () => {
    expect(toMountBody({ name: ' Leica M ', description: ' \n' })).toEqual({
      name: 'Leica M',
      description: null,
    });
  });
});
