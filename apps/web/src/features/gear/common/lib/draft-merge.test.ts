import { describe, expect, it } from 'vitest';

import { mergeDraft } from './draft-merge';

const base = { brand: 'Nikon', serial: '1', amount: '100', currency: 'USD' };
const price = [['amount', 'currency']];

describe('mergeDraft', () => {
  it('keeps my changes and the other device’s changes to other fields', () => {
    const { values, others } = mergeDraft(
      base,
      { ...base, brand: 'Canon' },
      { ...base, serial: '2' },
      price
    );
    expect(values).toEqual({ ...base, brand: 'Canon', serial: '2' });
    expect(others).toEqual([]);
  });

  it('reports a field that both changed, and keeps mine', () => {
    const { values, others } = mergeDraft(
      base,
      { ...base, serial: '3' },
      { ...base, serial: '2' },
      price
    );
    expect(values.serial).toBe('3');
    expect(others).toEqual(['serial']);
  });

  it('treats a group as one field', () => {
    const { values, others } = mergeDraft(
      base,
      { ...base, amount: '120' },
      { ...base, currency: 'EUR' },
      price
    );
    expect(values).toMatchObject({ amount: '120', currency: 'USD' });
    expect(others).toEqual(['currency', 'amount'].reverse());
  });
});
