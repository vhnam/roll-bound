import { expect, it } from 'vitest';

import en from '#/i18n/messages/en.json';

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

it('reports each problem as a message key that English has', () => {
  const result = scannerFormSchema.safeParse({
    name: ' ',
    description: 'x'.repeat(2001),
  });
  const messages = result.error?.issues.map((issue) => issue.message);

  expect(messages).toEqual(['scanners.nameRequired', 'scanners.max2000']);
  expect(en.scanners.nameRequired).toBeTruthy();
  expect(en.scanners.max2000).toBeTruthy();
});
