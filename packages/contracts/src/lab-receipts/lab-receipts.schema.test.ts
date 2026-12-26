import { describe, expect, it } from 'vitest';

import { createLabReceiptSchema } from './lab-receipts.schema';

const roll = 'a1b2c3d4-0000-4000-8000-000000000001';
const other = 'a1b2c3d4-0000-4000-8000-000000000002';
const receipt = {
  id: 'a1b2c3d4-0000-4000-8000-00000000000a',
  total: { amount: '12.50', currency: 'EUR' },
};
const line = (rollIds: string[]) => ({
  type: 'discount',
  amount: '1',
  rollIds,
});
const paths = (input: object) =>
  createLabReceiptSchema
    .safeParse({ ...receipt, ...input })
    .error?.issues.map((issue) => issue.path.join('.'));

describe('lab receipt rolls', () => {
  it('accepts lines that name rolls of the receipt', () => {
    expect(
      paths({ rollIds: [roll, other], lines: [line([roll]), line([])] })
    ).toBeUndefined();
  });

  it('refuses a line roll that is not on the receipt', () => {
    expect(
      paths({ rollIds: [roll], lines: [line([roll]), line([other])] })
    ).toEqual(['lines.1.rollIds']);
  });

  it('refuses a roll listed twice, on the receipt or on a line', () => {
    expect(paths({ rollIds: [roll, roll.toUpperCase()] })).toEqual(['rollIds']);
    expect(paths({ rollIds: [roll], lines: [line([roll, roll])] })).toEqual([
      'lines.0.rollIds',
    ]);
  });
});
