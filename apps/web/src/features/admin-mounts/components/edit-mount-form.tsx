'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import { DeleteMountDialog } from '#/features/admin-mounts/components/delete-mount-dialog';
import { MountFormScreen } from '#/features/admin-mounts/components/mount-form-screen';
import { ADMIN_MOUNTS_PATH } from '#/features/admin-mounts/constants/admin-mounts.constants';
import { useDeleteMount } from '#/features/admin-mounts/hooks/use-delete-mount';
import { useEditMountForm } from '#/features/admin-mounts/hooks/use-mount-form';
import {
  type AdminMount,
  adminMountQuery,
} from '#/features/admin-mounts/queries';
import { isNotFound } from '#/shared/lib/api-client';

type EditMountFormProps = { id: string };

/** The Edit mount screen: loads the mount, then shows the form filled in. */
export function EditMountForm({ id }: EditMountFormProps) {
  // Read once: a refetch must not replace what the administrator is typing.
  const query = useQuery({
    ...adminMountQuery(id),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  if (query.data) return <EditLoadedMount mount={query.data} />;

  if (query.isPending) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading the mount"
        className="flex flex-col gap-4 p-8"
      >
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="p-8">
      <Alert variant="destructive">
        <AlertDescription>
          {isNotFound(query.error)
            ? 'This mount was not found. It may have been deleted.'
            : "Couldn't load this mount."}
        </AlertDescription>
        <AlertAction>
          {isNotFound(query.error) ? (
            <Link
              href={ADMIN_MOUNTS_PATH}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Back to mounts
            </Link>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={query.isRefetching}
              onClick={() => void query.refetch()}
            >
              {query.isRefetching ? 'Retrying…' : 'Retry'}
            </Button>
          )}
        </AlertAction>
      </Alert>
    </div>
  );
}

function EditLoadedMount({ mount }: { mount: AdminMount }) {
  const router = useRouter();
  const deletion = useDeleteMount({
    onDeleted: () => router.replace(ADMIN_MOUNTS_PATH),
  });

  return (
    <>
      <MountFormScreen
        heading={`Edit ${mount.name}`}
        submitLabel="Save changes"
        controller={useEditMountForm(mount)}
        onDelete={() => deletion.open(mount)}
      />
      <DeleteMountDialog deletion={deletion} />
    </>
  );
}
