import type {
  AdminScanner,
  CreateScannerBody,
  Scanner,
  UpdateScannerBody,
} from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

const catalogPath = (id?: string) =>
  `/api/admin/scanners${id ? `/${encodeURIComponent(id)}` : ''}`;

export const fetchCatalogScanners = (signal?: AbortSignal) =>
  apiRequest<AdminScanner[]>(catalogPath(), { signal });

export const fetchCatalogScanner = (id: string, signal?: AbortSignal) =>
  apiRequest<Scanner>(catalogPath(id), { signal });

export const createCatalogScanner = (body: CreateScannerBody) =>
  apiRequest<Scanner>(catalogPath(), { method: 'POST', body });

export const updateCatalogScanner = ({
  id,
  ...body
}: UpdateScannerBody & { id: string }) =>
  apiRequest<Scanner>(catalogPath(id), { method: 'PUT', body });
