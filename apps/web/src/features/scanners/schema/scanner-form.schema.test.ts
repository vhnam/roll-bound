import { expect, it } from 'vitest';

import { scannerFormSchema, toScannerFields } from './scanner-form.schema';

it('validates and normalizes scanner fields', () => {
  expect(
    scannerFormSchema.safeParse({ name: ' ', description: '' }).success
  ).toBe(false);
  expect(
    scannerFormSchema.safeParse({
      name: 'Scanner',
      description: 'x'.repeat(2001),
    }).success
  ).toBe(false);
  expect(toScannerFields({ name: '  Scanner  ', description: '' })).toEqual({
    name: 'Scanner',
    description: null,
  });
});
