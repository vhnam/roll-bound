import {
  CAMERA_WRITABLE_FIELDS,
  type Camera,
  type CreateCameraBody,
  type UpdateCameraBody,
} from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

export type { Camera, CreateCameraBody } from '@roll-bound/contracts';

const CAMERAS_PATH = '/api/gear/cameras';
const cameraPath = (id: string) => `${CAMERAS_PATH}/${encodeURIComponent(id)}`;

export const fetchCameras = (signal?: AbortSignal) =>
  apiRequest<Camera[]>(CAMERAS_PATH, { signal });

export const fetchCamera = (id: string, signal?: AbortSignal) =>
  apiRequest<Camera>(cameraPath(id), { signal });

export const createCamera = (camera: CreateCameraBody) =>
  apiRequest<Camera>(CAMERAS_PATH, { method: 'POST', body: camera });

/**
 * A complete update: every writable field of the contract, based on the version in
 * `camera`. Read-only fields (canDelete, mountName) are left out by the field list.
 */
export function updateCamera(camera: Camera) {
  const body = Object.fromEntries(
    CAMERA_WRITABLE_FIELDS.map((field) => [field, camera[field]])
  );
  return apiRequest<Camera>(cameraPath(camera.id), {
    method: 'PUT',
    body: { ...body, expectedVersion: camera.version } as UpdateCameraBody,
  });
}

export const deleteCamera = ({ id, version }: Camera) =>
  apiRequest<{ id: string }>(`${cameraPath(id)}?expectedVersion=${version}`, {
    method: 'DELETE',
  });
