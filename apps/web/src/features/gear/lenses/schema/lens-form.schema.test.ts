import { describe, expect, it } from 'vitest';

import { toIsoDate } from '@roll-bound/ui/lib/iso-date';

import { EMPTY_LENS_FORM, lensFormSchema } from './lens-form.schema';

const form = (values: Partial<typeof EMPTY_LENS_FORM>) => ({
  ...EMPTY_LENS_FORM,
  brand: 'Nikon',
  model: 'Nikkor 50mm f/1.8',
  focalLength: '50',
  maxAperture: '1.8',
  mountId: 'other',
  ...values,
});

const purchaseDateErrors = (purchaseDate: string) =>
  lensFormSchema
    .safeParse(form({ purchaseDate }))
    .error?.issues.filter((issue) => issue.path[0] === 'purchaseDate')
    .map((issue) => issue.message) ?? [];

describe('purchaseDate', () => {
  it('accepts no date, a past date and today', () => {
    expect(purchaseDateErrors('')).toEqual([]);
    expect(purchaseDateErrors('2024-09-14')).toEqual([]);
    expect(purchaseDateErrors(toIsoDate(new Date()))).toEqual([]);
  });

  it('refuses tomorrow', () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(purchaseDateErrors(toIsoDate(tomorrow))).toEqual([
      "The purchase date can't be in the future.",
    ]);
  });
});
