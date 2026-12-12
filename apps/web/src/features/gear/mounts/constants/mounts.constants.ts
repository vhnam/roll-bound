export const ADMIN_MOUNTS_PATH = '/admin/mounts';
export const NEW_MOUNT_PATH = `${ADMIN_MOUNTS_PATH}/new`;
export const editMountPath = (id: string) =>
  `${ADMIN_MOUNTS_PATH}/${encodeURIComponent(id)}/edit`;

export const MOUNT_NAME_MAX_LENGTH = 200;
export const MOUNT_DESCRIPTION_MAX_LENGTH = 2000;
