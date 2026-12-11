import {
  type CreateLensBody,
  LENS_WRITABLE_FIELDS,
  type Lens,
  type UpdateLensBody,
} from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

export type { CreateLensBody, Lens } from '@roll-bound/contracts';

const LENSES_PATH = '/api/gear/lenses';
const lensPath = (id: string) => `${LENSES_PATH}/${encodeURIComponent(id)}`;

export const fetchLenses = (signal?: AbortSignal) =>
  apiRequest<Lens[]>(LENSES_PATH, { signal });

export const fetchLens = (id: string, signal?: AbortSignal) =>
  apiRequest<Lens>(lensPath(id), { signal });

export const createLens = (lens: CreateLensBody) =>
  apiRequest<Lens>(LENSES_PATH, { method: 'POST', body: lens });

/**
 * A complete update: every writable field of the contract, based on the version in
 * `lens`. Read-only fields (canDelete, mountName) are left out by the field list, so
 * a new read-only field can't make the api refuse the body.
 */
export function updateLens(lens: Lens) {
  const body = Object.fromEntries(
    LENS_WRITABLE_FIELDS.map((field) => [field, lens[field]])
  );
  return apiRequest<Lens>(lensPath(lens.id), {
    method: 'PUT',
    body: { ...body, expectedVersion: lens.version } as UpdateLensBody,
  });
}

export const deleteLens = ({ id, version }: Lens) =>
  apiRequest<{ id: string }>(`${lensPath(id)}?expectedVersion=${version}`, {
    method: 'DELETE',
  });
