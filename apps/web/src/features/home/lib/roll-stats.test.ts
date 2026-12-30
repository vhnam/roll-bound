import { describe, expect, it } from 'vitest';

import type { FilmRoll } from '@roll-bound/contracts';

import {
  countByBrand,
  spendBySource,
  totalPrices,
} from '#/features/home/lib/roll-stats';

const roll = (
  brand: string,
  stockId: string,
  source: string | null = null,
  amount?: string,
  currency = 'VND'
) =>
  ({
    stock: { id: stockId, brand, name: stockId },
    source,
    purchasePrice: amount ? { amount, currency } : null,
  }) as FilmRoll;

describe('countByBrand', () => {
  it('counts and totals rolls by brand, in name order', () => {
    expect(
      countByBrand([
        roll('Kodak', 'Portra', null, '100'),
        roll('Kodak', 'Gold'),
        roll('Kodak', 'Portra', null, '50'),
        roll('Ilford', 'HP5'),
      ])
    ).toEqual([
      {
        key: 'ilford',
        name: 'Ilford',
        count: 1,
        totals: [],
      },
      {
        key: 'kodak',
        name: 'Kodak',
        count: 3,
        totals: [{ currency: 'VND', amount: 150, count: 2 }],
      },
    ]);
  });
});

describe('brand spellings', () => {
  it('merges brands that differ only in case or spacing', () => {
    expect(
      countByBrand([roll('Kodak', 'Gold'), roll(' kodak ', 'Mine')])
    ).toEqual([{ key: 'kodak', name: 'Kodak', count: 2, totals: [] }]);
  });
});

describe('totalPrices', () => {
  it('keeps currencies apart and skips unpriced rolls', () => {
    expect(
      totalPrices([
        roll('Kodak', 'Gold', null, '100'),
        roll('Kodak', 'Gold', null, '9.5', 'USD'),
        roll('Kodak', 'Gold'),
      ])
    ).toEqual([
      { currency: 'VND', amount: 100, count: 1 },
      { currency: 'USD', amount: 9.5, count: 1 },
    ]);
  });
});

describe('spendBySource', () => {
  it('merges spellings and puts a missing source last', () => {
    expect(
      spendBySource([
        roll('Kodak', 'Gold', null, '20'),
        roll('Kodak', 'Gold', 'Film Shop', '100'),
        roll('Kodak', 'Gold', ' film  shop ', '50'),
        roll('Kodak', 'Gold', 'Unpriced'),
      ])
    ).toEqual([
      {
        key: 'film shop',
        name: 'Film Shop',
        count: 2,
        totals: [{ currency: 'VND', amount: 150, count: 2 }],
      },
      {
        key: '',
        name: '',
        count: 1,
        totals: [{ currency: 'VND', amount: 20, count: 1 }],
      },
    ]);
  });
});
