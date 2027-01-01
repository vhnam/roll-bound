import { describe, expect, it } from 'vitest';

import type { FilmRoll } from '@roll-bound/contracts';

import { expiryStatus, groupExpiringSoon } from './film-roll-expiry';

const today = new Date(2026, 11, 16);

const roll = (over: Partial<FilmRoll>) =>
  ({
    filmStockId: 'stock-1',
    format: '135',
    status: 'inStock',
    expiryYear: null,
    expiryMonth: null,
    stock: { brand: 'Kodak', name: 'Portra' },
    ...over,
  }) as FilmRoll;

describe('groupExpiringSoon', () => {
  const soon = { expiryYear: 2027, expiryMonth: 2 };

  it('groups only the available rolls that expire soon, by stock and format', () => {
    const groups = groupExpiringSoon(
      [
        roll(soon),
        roll({ ...soon, expiryMonth: 1 }),
        roll({ ...soon, format: '120' }),
        roll({ expiryYear: 2026, expiryMonth: 11 }),
        roll({ expiryYear: 2027, expiryMonth: 3 }),
        roll({ expiryYear: 2027 }),
        roll({}),
        roll({ ...soon, status: 'loaded' }),
      ],
      today
    );
    expect(
      groups.map(({ roll: first, count, earliest }) => [
        first.format,
        count,
        earliest?.expiryMonth,
      ])
    ).toEqual([
      ['120', 1, 2],
      ['135', 2, 1],
    ]);
  });
});

describe('expiryStatus', () => {
  const soon = { expiryYear: 2027, expiryMonth: 2 };
  const past = { expiryYear: 2026, expiryMonth: 11 };

  it.each(['inStock', 'loaded'] as const)('warns about a %s roll', (status) => {
    expect(expiryStatus(roll({ ...soon, status }), today)).toBe('expiresSoon');
  });

  it.each(['exposed', 'sentToLab', 'developed', 'discarded'] as const)(
    'does not warn about a %s roll, but still calls it expired',
    (status) => {
      expect(expiryStatus(roll({ ...soon, status }), today)).toBe('notExpired');
      expect(expiryStatus(roll({ ...past, status }), today)).toBe('expired');
    }
  );
});
