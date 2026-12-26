'use client';

import type { FilmRoll } from '@roll-bound/contracts';

import { FilmRollDetails } from '#/features/film-rolls';
import { RollReceiptsCard } from '#/features/lab-receipts';

import { FilmRollDevelopment } from './film-roll-development';
import { FilmRollScan } from './film-roll-scan';

function RollActions({ roll }: { roll: FilmRoll }) {
  return (
    <>
      <FilmRollDevelopment roll={roll} />
      <FilmRollScan roll={roll} />
    </>
  );
}

export function RollDetailsWithDevelopment({ id }: { id: string }) {
  return (
    <FilmRollDetails
      id={id}
      Development={RollActions}
      Receipts={RollReceiptsCard}
    />
  );
}
