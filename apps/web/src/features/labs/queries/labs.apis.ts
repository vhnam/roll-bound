import type {
  FilmRoll,
  CreateLabBody,
  Lab,
  LabDetail,
  LabListItem,
  LabPreference,
  SaveLabPreferenceBody,
  UpdateLabBody,
} from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

const LABS_API_PATH = '/api/labs';
const labApiPath = (id: string) => `${LABS_API_PATH}/${encodeURIComponent(id)}`;

export const fetchLabs = (signal?: AbortSignal) =>
  apiRequest<LabListItem[]>(LABS_API_PATH, { signal });

export const fetchLab = (id: string, signal?: AbortSignal) =>
  apiRequest<LabDetail>(labApiPath(id), { signal });

export const createLab = (body: CreateLabBody) =>
  apiRequest<Lab>(LABS_API_PATH, { method: 'POST', body });

export const updateLab = ({ id, ...body }: UpdateLabBody & { id: string }) =>
  apiRequest<Lab>(labApiPath(id), { method: 'PUT', body });

export const saveLabPreference = ({
  id,
  ...body
}: SaveLabPreferenceBody & { id: string }) =>
  apiRequest<LabPreference>(`${labApiPath(id)}/preference`, {
    method: 'PUT',
    body,
  });

export const fetchOwnRolls = (signal?: AbortSignal) =>
  apiRequest<FilmRoll[]>('/api/film-rolls', { signal });
