import {
  type CreateFilmStockBody,
  type FilmStock,
  type UpdateFilmStockBody,
} from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

export type { FilmStock, CreateFilmStockBody } from '@roll-bound/contracts';

const FILM_STOCKS_API_PATH = '/api/film-stocks';
const filmStockApiPath = (id: string) =>
  `${FILM_STOCKS_API_PATH}/${encodeURIComponent(id)}`;

export const fetchFilmStocks = (signal?: AbortSignal) =>
  apiRequest<FilmStock[]>(FILM_STOCKS_API_PATH, { signal });

export const fetchFilmStock = (id: string, signal?: AbortSignal) =>
  apiRequest<FilmStock>(filmStockApiPath(id), { signal });

export const createFilmStock = (body: CreateFilmStockBody) =>
  apiRequest<FilmStock>(FILM_STOCKS_API_PATH, { method: 'POST', body });

export const updateFilmStock = ({
  id,
  ...body
}: UpdateFilmStockBody & { id: string }) =>
  apiRequest<FilmStock>(filmStockApiPath(id), { method: 'PUT', body });
