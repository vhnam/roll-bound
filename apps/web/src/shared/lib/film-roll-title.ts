import type { FilmRoll } from '@roll-bound/contracts';

import type { Labels } from '#/shared/hooks/use-labels';

export const filmRollTitle = (roll: FilmRoll, labels: Labels) =>
  `${roll.stock.brand} ${roll.stock.name} · ${labels.rollFormat(roll.format)}`;
