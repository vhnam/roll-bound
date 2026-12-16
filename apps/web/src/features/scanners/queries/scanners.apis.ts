import type {
  AdminScanner,
  CreateScannerBody,
  Scanner,
  UpdateScannerBody,
} from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

const SCANNERS_API_PATH = '/api/scanners';
const scannerApiPath = (id: string) =>
  `${SCANNERS_API_PATH}/${encodeURIComponent(id)}`;

export const fetchScanners = (signal?: AbortSignal, admin = false) =>
  apiRequest<Scanner[]>(admin ? '/api/admin/scanners' : SCANNERS_API_PATH, {
    signal,
  });

export const fetchAdminScanners = (signal?: AbortSignal) =>
  apiRequest<AdminScanner[]>('/api/admin/scanners', { signal });

export const fetchScanner = (id: string, signal?: AbortSignal) =>
  apiRequest<Scanner>(scannerApiPath(id), { signal });

export const createScanner = (body: CreateScannerBody) =>
  apiRequest<Scanner>(SCANNERS_API_PATH, { method: 'POST', body });

export const updateScanner = ({
  id,
  ...body
}: UpdateScannerBody & { id: string }) =>
  apiRequest<Scanner>(scannerApiPath(id), { method: 'PUT', body });

const catalogPath = (id?: string) =>
  `/api/admin/scanners${id ? `/${encodeURIComponent(id)}` : ''}`;
export const fetchCatalogScanner = (id: string, signal?: AbortSignal) =>
  apiRequest<Scanner>(catalogPath(id), { signal });
export const createCatalogScanner = (body: CreateScannerBody) =>
  apiRequest<Scanner>(catalogPath(), { method: 'POST', body });
export const updateCatalogScanner = ({
  id,
  ...body
}: UpdateScannerBody & { id: string }) =>
  apiRequest<Scanner>(catalogPath(id), { method: 'PUT', body });
