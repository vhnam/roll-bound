import type {
  CreateScannerBody,
  Scanner,
  UpdateScannerBody,
} from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

const SCANNERS_API_PATH = '/api/scanners';
const scannerApiPath = (id: string) =>
  `${SCANNERS_API_PATH}/${encodeURIComponent(id)}`;

export const fetchScanners = (signal?: AbortSignal) =>
  apiRequest<Scanner[]>(SCANNERS_API_PATH, { signal });

export const fetchScanner = (id: string, signal?: AbortSignal) =>
  apiRequest<Scanner>(scannerApiPath(id), { signal });

export const createScanner = (body: CreateScannerBody) =>
  apiRequest<Scanner>(SCANNERS_API_PATH, { method: 'POST', body });

export const updateScanner = ({
  id,
  ...body
}: UpdateScannerBody & { id: string }) =>
  apiRequest<Scanner>(scannerApiPath(id), { method: 'PUT', body });
