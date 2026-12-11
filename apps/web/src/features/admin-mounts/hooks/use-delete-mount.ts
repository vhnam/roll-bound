import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { ERROR_CODES } from '@roll-bound/contracts';
import { toast } from '@roll-bound/ui/components/toast';

import {
  type AdminMount,
  adminMountQuery,
  useDeleteMountMutation,
} from '#/features/admin-mounts/queries';
import { ApiError, isNotFound } from '#/shared/lib/api-client';

type DeleteOptions = { onDeleted: (mount: AdminMount) => void };

/**
 * The delete dialog of a mount. A mount that gear uses can't be deleted: the dialog
 * says how many cameras and lenses have it, as a number only. If the server finds a
 * mount in use that the page thought unused, the dialog turns into that version.
 */
export function useDeleteMount({ onDeleted }: DeleteOptions) {
  const queryClient = useQueryClient();
  const { mutateAsync: remove } = useDeleteMountMutation();
  // Kept after closing, so the dialog keeps its text while it animates out.
  const [target, setTarget] = useState<AdminMount | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  function open(mount: AdminMount) {
    setTarget(mount);
    setIsOpen(true);
    setNotice(null);
  }

  function close() {
    if (!isDeleting) setIsOpen(false);
  }

  function finish(mount: AdminMount) {
    setIsOpen(false);
    toast.add({ title: `Deleted ${mount.name}.`, type: 'success' });
    onDeleted(mount);
  }

  // Reads the mount again: gone is deleted, a newer version is a change on another device.
  async function refresh(mount: AdminMount, reason: string) {
    try {
      const latest = await queryClient.fetchQuery(adminMountQuery(mount.id));
      setTarget(latest);
      setNotice(reason);
    } catch (error) {
      if (isNotFound(error)) {
        finish(mount);
      } else {
        setNotice(
          `Couldn't confirm whether ${mount.name} was deleted. It may still be deleted.`
        );
      }
    }
  }

  async function confirm() {
    if (!target || !isOpen || isDeleting) return;
    const mount = target;
    setIsDeleting(true);
    setNotice(null);
    try {
      await remove({ id: mount.id, version: mount.version });
      finish(mount);
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.code === ERROR_CODES.MOUNT_IN_USE
      ) {
        await refresh(mount, '');
      } else if (
        error instanceof ApiError &&
        error.code === ERROR_CODES.STALE_VERSION
      ) {
        await refresh(
          mount,
          `${mount.name} was changed on another device. Check it, then press Delete again.`
        );
      } else if (isNotFound(error)) {
        finish(mount);
      } else if (error instanceof ApiError) {
        setNotice(`Couldn't delete ${mount.name}. Try again.`);
      } else {
        await refresh(
          mount,
          `Couldn't confirm whether ${mount.name} was deleted. It may still be deleted.`
        );
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return { target, isOpen, isDeleting, notice, open, close, confirm };
}

export type MountDeletion = ReturnType<typeof useDeleteMount>;
