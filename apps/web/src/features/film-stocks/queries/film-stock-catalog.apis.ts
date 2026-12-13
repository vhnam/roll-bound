import type { CreateFilmStockBody, FilmStock } from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

const CATALOG_API_PATH = '/api/admin/film-stocks';

export const fetchCatalogStocks = (signal?: AbortSignal) =>
  apiRequest<FilmStock[]>(CATALOG_API_PATH, { signal });

export const createCatalogStock = (body: CreateFilmStockBody) =>
  apiRequest<FilmStock>(CATALOG_API_PATH, { method: 'POST', body });
