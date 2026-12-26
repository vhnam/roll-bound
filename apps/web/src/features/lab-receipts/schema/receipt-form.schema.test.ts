import { describe, expect, it } from 'vitest';

import {
  EMPTY_RECEIPT_FORM,
  receiptFieldErrors,
  receiptFormSchema,
  toReceiptFields,
  withoutRoll,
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

describe('withoutRoll', () => {
  it('removes a roll from every line and keeps the lines', () => {
    expect(withoutRoll(values.lines, 'kept')).toEqual([
      { type: 'scanning', amount: '5', rollIds: ['deleted'] },
      { type: 'discount', amount: '1', rollIds: ['removed'] },
    ]);
  });
});

describe('line errors', () => {
  it('asks for a type and a valid amount on the line that lacks them', () => {
    const result = receiptFormSchema.safeParse({
      ...values,
      lines: [
        { type: 'discount', amount: '0', rollIds: [] },
        { type: '', amount: '', rollIds: [] },
        { type: 'scanning', amount: '-1', rollIds: [] },
      ],
    });
    expect(result.error?.issues.map((issue) => issue.path.join('.'))).toEqual([
      'lines.1.type',
      'lines.1.amount',
      'lines.2.amount',
    ]);
  });

  it('puts the api errors of a line on that line', () => {
    expect(
      receiptFieldErrors({
        'lines.1.rollIds': 'x',
        'lines.0.rollIds.2': 'x',
        'lines.2.amount': 'x',
      }).map((error) => error.field)
    ).toEqual(['lines.1.rollIds', 'lines.0.rollIds', 'lines.2.amount']);
  });
});
