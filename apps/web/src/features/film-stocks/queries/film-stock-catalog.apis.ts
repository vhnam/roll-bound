import type {
  AdminFilmStock,
  CreateFilmStockBody,
  FilmStock,
  UpdateFilmStockBody,
} from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

const CATALOG_API_PATH = '/api/admin/film-stocks';

export const fetchCatalogStocks = (signal?: AbortSignal) =>
  apiRequest<AdminFilmStock[]>(CATALOG_API_PATH, { signal });

export const createCatalogStock = (body: CreateFilmStockBody) =>
  apiRequest<FilmStock>(CATALOG_API_PATH, { method: 'POST', body });

export const fetchCatalogStock = (id: string, signal?: AbortSignal) =>
  apiRequest<FilmStock>(`${CATALOG_API_PATH}/${encodeURIComponent(id)}`, {
    signal,
  });

export const updateCatalogStock = ({
  id,
  ...body
}: UpdateFilmStockBody & { id: string }) =>
  apiRequest<FilmStock>(`${CATALOG_API_PATH}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body,
  });
