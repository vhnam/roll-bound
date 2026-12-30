import { describe, expect, it } from 'vitest';

import {
  EMPTY_RECEIPT_FORM,
  receiptFieldErrors,
  receiptFormSchema,
  toReceiptFields,
  toReceiptFormValues,
  withoutRoll,
} from '#/features/lab-receipts/schema/receipt-form.schema';

const values = {
  ...EMPTY_RECEIPT_FORM,
  amount: '12.50',
  currency: 'EUR',
  orderCode: '  ',
  rollIds: ['kept', 'deleted'],
  lines: [
    {
      type: 'scanning' as const,
      title: '',
      description: '',
      amount: '5',
      rollIds: ['kept', 'deleted'],
    },
    {
      type: 'discount' as const,
      title: '',
      description: '',
      amount: '1',
      rollIds: ['removed'],
    },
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
        {
          type: 'scanning',
          title: null,
          description: null,
          amount: '5',
          rollIds: ['kept'],
        },
        {
          type: 'discount',
          title: null,
          description: null,
          amount: '1',
          rollIds: [],
        },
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

describe('line title and description', () => {
  it('trims them and loads them back into the form', () => {
    const sent = toReceiptFields(
      {
        ...values,
        lines: [
          {
            type: 'developmentScanning',
            title: ' Roll 1 ',
            description: ' **pushed** ',
            amount: '5',
            rollIds: [],
          },
        ],
      },
      undefined
    );
    const loaded = toReceiptFormValues({
      ...sent,
      id: 'id',
      labName: null,
      labStatus: null,
      version: 1,
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    expect(loaded.lines).toEqual([
      {
        type: 'developmentScanning',
        title: 'Roll 1',
        description: '**pushed**',
        amount: '5',
        rollIds: [],
      },
    ]);
  });
});

describe('withoutRoll', () => {
  it('removes a roll from every line and keeps the lines', () => {
    expect(withoutRoll(values.lines, 'kept')).toEqual([
      {
        type: 'scanning',
        title: '',
        description: '',
        amount: '5',
        rollIds: ['deleted'],
      },
      {
        type: 'discount',
        title: '',
        description: '',
        amount: '1',
        rollIds: ['removed'],
      },
    ]);
  });
});

describe('line errors', () => {
  it('asks for a type and a valid amount on the line that lacks them', () => {
    const result = receiptFormSchema.safeParse({
      ...values,
      lines: [
        {
          type: 'discount',
          title: '',
          description: '',
          amount: '0',
          rollIds: [],
        },
        { type: '', title: '', description: '', amount: '', rollIds: [] },
        {
          type: 'scanning',
          title: '',
          description: '',
          amount: '-1',
          rollIds: [],
        },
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
