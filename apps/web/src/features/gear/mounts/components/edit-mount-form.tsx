'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import { DeleteMountDialog } from '#/features/gear/mounts/components/delete-mount-dialog';
import { MountForm } from '#/features/gear/mounts/components/mount-form';
import { ADMIN_MOUNTS_PATH } from '#/features/gear/mounts/constants/mounts.constants';
import { useDeleteMount } from '#/features/gear/mounts/hooks/use-delete-mount';
import { useEditMountForm } from '#/features/gear/mounts/hooks/use-edit-mount-form';
import {
  type AdminMount,
  adminMountQuery,
} from '#/features/gear/mounts/queries';

import { isNotFound } from '#/shared/lib/api-client';

type EditMountFormProps = { id: string };

/** The Edit mount screen: loads the mount, then shows the form filled in. */
export function EditMountForm({ id }: EditMountFormProps) {
  const translate = useTranslations('mounts');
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
        aria-label={translate('loadingOne')}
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
          {translate(isNotFound(query.error) ? 'notFound' : 'loadOneFailed')}
        </AlertDescription>
        <AlertAction>
          {isNotFound(query.error) ? (
            <Link
              href={ADMIN_MOUNTS_PATH}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              {translate('back')}
            </Link>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={query.isRefetching}
              onClick={() => void query.refetch()}
            >
              {translate(query.isRefetching ? 'retrying' : 'retry')}
            </Button>
          )}
        </AlertAction>
      </Alert>
    </div>
  );
}

function EditLoadedMount({ mount }: { mount: AdminMount }) {
  const translate = useTranslations('mounts');
  const router = useRouter();
  const deletion = useDeleteMount({
    onDeleted: () => router.replace(ADMIN_MOUNTS_PATH),
  });

  return (
    <>
      <MountForm
        heading={translate('edit', { name: mount.name })}
        submitLabel={translate('saveChanges')}
        controller={useEditMountForm(mount)}
        onDelete={() => deletion.open(mount)}
      />
      <DeleteMountDialog deletion={deletion} />
    </>
  );
}
