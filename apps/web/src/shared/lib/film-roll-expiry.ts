import type { FilmRoll } from '@roll-bound/contracts';

export type ExpiryStatus = 'expired' | 'expiresSoon' | 'notExpired' | 'unknown';

export function expiryStatus(
  roll: FilmRoll,
  today = new Date()
): ExpiryStatus | null {
  if (!roll.expiryYear) return 'unknown';
  if (!roll.expiryMonth) return null;
  const end = new Date(roll.expiryYear, roll.expiryMonth, 0);
  const current = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );
  if (end < current) return 'expired';
  // Only film that can still be shot is worth a warning.
  if (roll.status !== 'inStock' && roll.status !== 'loaded')
    return 'notExpired';
  const warning = new Date(current);
  const day = warning.getDate();
  warning.setDate(1);
  warning.setMonth(warning.getMonth() + 3);
  warning.setDate(
    Math.min(
      day,
      new Date(warning.getFullYear(), warning.getMonth() + 1, 0).getDate()
    )
  );
  return end <= warning ? 'expiresSoon' : 'notExpired';
}

export function expiryLabel(
  roll: Pick<FilmRoll, 'expiryYear' | 'expiryMonth'>,
  notRecorded: string
) {
  return roll.expiryYear
    ? `${roll.expiryMonth ? `${String(roll.expiryMonth).padStart(2, '0')}/` : ''}${roll.expiryYear}`
    : notRecorded;
}

export function groupRolls(
  available: FilmRoll[],
  matching: FilmRoll[],
  today = new Date()
) {
  const groups = new Map<
    string,
    {
      roll: FilmRoll;
      count: number;
      expired: number;
      earliest: FilmRoll | null;
    }
  >();
  const matchingKeys = new Set(
    matching.map((roll) => `${roll.filmStockId}:${roll.format}`)
  );
  for (const roll of available) {
    const key = `${roll.filmStockId}:${roll.format}`;
    if (!matchingKeys.has(key)) continue;
    const group = groups.get(key) ?? {
      roll,
      count: 0,
      expired: 0,
      earliest: null,
    };
    group.count += 1;
    if (expiryStatus(roll, today) === 'expired') group.expired += 1;
    if (
      roll.expiryYear &&
      (!group.earliest ||
        roll.expiryYear < group.earliest.expiryYear! ||
        (roll.expiryYear === group.earliest.expiryYear &&
          (!roll.expiryMonth ||
            (group.earliest.expiryMonth &&
              roll.expiryMonth < group.earliest.expiryMonth))))
    )
      group.earliest = roll;
    groups.set(key, group);
  }
  return [...groups.values()].sort((first, second) =>
    `${first.roll.stock.brand} ${first.roll.stock.name} ${first.roll.format}`.localeCompare(
      `${second.roll.stock.brand} ${second.roll.stock.name} ${second.roll.format}`
    )
  );
}

/** Home's warning: the available rolls inside the warning period, grouped. */
export function groupExpiringSoon(all: FilmRoll[], today = new Date()) {
  const soon = all.filter(
    (roll) =>
      roll.status === 'inStock' && expiryStatus(roll, today) === 'expiresSoon'
  );
  return groupRolls(soon, soon, today);
}
