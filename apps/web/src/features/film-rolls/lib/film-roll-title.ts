import type { FilmRoll } from '@roll-bound/contracts';

export const filmRollTitle = (roll: FilmRoll) =>
  `${roll.stock.brand} ${roll.stock.name} · ${roll.format}`;
