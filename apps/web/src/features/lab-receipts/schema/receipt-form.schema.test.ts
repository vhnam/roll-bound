import { describe, expect, it } from 'vitest';

import {
  EMPTY_RECEIPT_FORM,
  toReceiptFields,
} from '#/features/lab-receipts/schema/receipt-form.schema';

const values = {
  ...EMPTY_RECEIPT_FORM,
  amount: '12.50',
  currency: 'EUR',
  orderCode: '  ',
  rollIds: ['kept', 'deleted'],
  lines: [
    { type: 'scanning' as const, amount: '5', rollIds: ['kept', 'deleted'] },
    { type: 'discount' as const, amount: '1', rollIds: ['removed'] },
  ],
};

describe('toReceiptFields', () => {
  it('sends only rolls that exist, and lines only name rolls of the receipt', () => {
    expect(toReceiptFields(values, new Set(['kept', 'removed']))).toEqual({
      total: { amount: '12.50', currency: 'EUR' },
      date: null,
      labId: null,
      orderCode: null,
      rollIds: ['kept'],
      lines: [
        { type: 'scanning', amount: '5', rollIds: ['kept'] },
        { type: 'discount', amount: '1', rollIds: [] },
      ],
    });
  });

  it('keeps every roll while the roll list is not loaded', () => {
    expect(toReceiptFields(values, undefined).rollIds).toEqual([
      'kept',
      'deleted',
    ]);
  });
});
