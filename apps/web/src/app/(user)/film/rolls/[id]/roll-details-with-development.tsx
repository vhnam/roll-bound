'use client';

import { FilmRollDetails } from '#/features/film-rolls';

import { FilmRollDevelopment } from './film-roll-development';

export function RollDetailsWithDevelopment({ id }: { id: string }) {
  return <FilmRollDetails id={id} Development={FilmRollDevelopment} />;
}
