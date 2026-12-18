import type { FilmRoll } from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

/** The one declaration of the film roll list; features share it through shared/. */
export const rollsQuery = {
  queryKey: ['film-rolls'],
  queryFn: () => apiRequest<FilmRoll[]>('/api/film-rolls'),
};
