import type {
  AdminLab,
  CreateLabBody,
  Lab,
  UpdateLabBody,
} from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

const CATALOG_API_PATH = '/api/admin/labs';
const catalogLabPath = (id: string) =>
  `${CATALOG_API_PATH}/${encodeURIComponent(id)}`;

export const fetchCatalogLabs = (signal?: AbortSignal) =>
  apiRequest<AdminLab[]>(CATALOG_API_PATH, { signal });

export const fetchCatalogLab = (id: string, signal?: AbortSignal) =>
  apiRequest<Lab>(catalogLabPath(id), { signal });

export const createCatalogLab = (body: CreateLabBody) =>
  apiRequest<Lab>(CATALOG_API_PATH, { method: 'POST', body });

export const updateCatalogLab = ({
  id,
  ...body
}: UpdateLabBody & { id: string }) =>
  apiRequest<Lab>(catalogLabPath(id), { method: 'PUT', body });
