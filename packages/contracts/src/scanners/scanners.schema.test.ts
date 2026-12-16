import { expect, it } from 'vitest';

import { scannerFieldsSchema } from './scanners.schema';

it('validates scanner name and description limits', () => {
  expect(
    scannerFieldsSchema.safeParse({
      name: 'x'.repeat(200),
      description: 'x'.repeat(2000),
    }).success
  ).toBe(true);
  expect(scannerFieldsSchema.safeParse({ name: ' ' }).success).toBe(false);
  expect(scannerFieldsSchema.safeParse({ name: 'x'.repeat(201) }).success).toBe(
    false
  );
  expect(
    scannerFieldsSchema.safeParse({
      name: 'Scanner',
      description: 'x'.repeat(2001),
    }).success
  ).toBe(false);
});
