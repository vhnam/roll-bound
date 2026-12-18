import { describe, expect, it } from 'vitest';

import { toIsoDate } from '@roll-bound/ui/lib/date';

import type { Lens } from '#/features/gear/lenses/queries';

import {
  EMPTY_LENS_FORM,
  fieldErrorsOf,
  lensFormSchema,
  toCreateLensBody,
  toLensFormValues,
} from './lens-form.schema';

const form = (values: Partial<typeof EMPTY_LENS_FORM>) => ({
  ...EMPTY_LENS_FORM,
  brand: 'Nikon',
  model: 'Nikkor 50mm f/1.8',
  focalLength: '50',
  maxAperture: '1.8',
  mountId: 'unknown',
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
      'gear.validation.purchaseDateFuture',
    ]);
  });
});

const savedLens: Lens = {
  id: '0b8f6c1e-7a52-4a5e-9d7e-3f1c2b4a5d6e',
  version: 3,
  brand: 'Canon',
  model: 'FD 35-70mm',
  nickname: 'Holiday zoom',
  serialNumber: '0012345',
  ownership: 'previouslyOwned',
  favorite: true,
  mountId: null,
  mountName: null,
  focalMinMm: 35,
  focalMaxMm: 70,
  maxApertureWide: 3.5,
  maxApertureTele: 4.5,
  apertures: [3.5, 4, 5.6, 8, 11, 16, 22],
  purchaseDate: '2024-09-20',
  purchasePrice: { amount: '120.50', currency: 'USD' },
  condition: 'excellent',
  notes: '**Clean** glass',
  canDelete: true,
} as Lens;

describe('toLensFormValues', () => {
  it('fills the form as the photographer would type it', () => {
    expect(toLensFormValues(savedLens)).toMatchObject({
      focalLength: '35-70',
      maxAperture: '3.5-4.5',
      mountId: 'unknown',
      smallestAperture: '22',
      stopSpacing: 'full',
      purchaseAmount: '120.50',
      purchaseCurrency: 'USD',
      previouslyOwned: true,
    });
  });

  it('saves back the same values, which the form accepts', () => {
    const values = toLensFormValues(savedLens);
    expect(lensFormSchema.safeParse(values).success).toBe(true);
    const {
      id: _id,
      favorite: _favorite,
      ...body
    } = toCreateLensBody(savedLens.id, values);
    expect({ ...savedLens, ...body }).toEqual(savedLens);
  });
});

describe('fieldErrorsOf', () => {
  it('maps contract fields to form fields and drops unknown ones', () => {
    expect(
      fieldErrorsOf({
        focalMaxMm: 'Too long.',
        'purchasePrice.currency': 'Unknown code.',
        version: 'Ignored.',
      })
    ).toEqual([
      { field: 'focalLength', reason: 'Too long.' },
      { field: 'purchaseCurrency', reason: 'Unknown code.' },
    ]);
  });
});

describe('required fields', () => {
  it('name the translation of each message, not English text', () => {
    const result = lensFormSchema.safeParse(
      form({ brand: '', model: '', mountId: '' })
    );
    const messages = Object.fromEntries(
      result.error?.issues.map((issue) => [issue.path[0], issue.message]) ?? []
    );
    expect(messages).toEqual({
      brand: 'lenses.validation.brandRequired',
      model: 'lenses.validation.modelRequired',
      mountId: 'lenses.validation.mountRequired',
    });
  });
});
