import type {
  AdminMount,
  CreateMountBody,
  Mount,
  UpdateMountBody,
} from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

export type { AdminMount, Mount } from '@roll-bound/contracts';

const MOUNTS_PATH = '/api/mounts';
const ADMIN_MOUNTS_API_PATH = '/api/admin/mounts';
const adminMountPath = (id: string) =>
  `${ADMIN_MOUNTS_API_PATH}/${encodeURIComponent(id)}`;

/** GET /api/mounts: every photographer. */
export const fetchMounts = (signal?: AbortSignal) =>
  apiRequest<Mount[]>(MOUNTS_PATH, { signal });

/** The calls below are for administrators. */
export const fetchAdminMounts = (signal?: AbortSignal) =>
  apiRequest<AdminMount[]>(ADMIN_MOUNTS_API_PATH, { signal });

export const fetchAdminMount = (id: string, signal?: AbortSignal) =>
  apiRequest<AdminMount>(adminMountPath(id), { signal });

export const createMount = (body: CreateMountBody) =>
  apiRequest<AdminMount>(ADMIN_MOUNTS_API_PATH, { method: 'POST', body });

export const updateMount = ({
  id,
  ...body
}: UpdateMountBody & { id: string }) =>
  apiRequest<AdminMount>(adminMountPath(id), { method: 'PUT', body });

export const deleteMount = ({ id, version }: { id: string; version: number }) =>
  apiRequest<{ id: string }>(
    `${adminMountPath(id)}?expectedVersion=${version}`,
    {
      method: 'DELETE',
    }
  );
