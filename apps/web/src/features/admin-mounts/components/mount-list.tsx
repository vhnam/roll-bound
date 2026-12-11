'use client';

import {
  IconDots,
  IconPencil,
  IconPlus,
  IconSearch,
  IconTrash,
} from '@tabler/icons-react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useRef, useState } from 'react';

import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button } from '@roll-bound/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@roll-bound/ui/components/dropdown-menu';
import { Input } from '@roll-bound/ui/components/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@roll-bound/ui/components/table';

import { DeleteMountDialog } from '#/features/admin-mounts/components/delete-mount-dialog';
import {
  editMountPath,
  NEW_MOUNT_PATH,
} from '#/features/admin-mounts/constants/admin-mounts.constants';
import { useDeleteMount } from '#/features/admin-mounts/hooks/use-delete-mount';
import { mountExcerpt } from '#/features/admin-mounts/lib/mount-excerpt';
import {
  type AdminMount,
  adminMountsQuery,
} from '#/features/admin-mounts/queries';
import { ListSkeleton } from '#/shared/components/list-skeleton';

const SEARCH_PARAM = 'search';

const matches = (mount: AdminMount, search: string) => {
  const needle = search.toLowerCase();
  return (
    mount.name.toLowerCase().includes(needle) ||
    mountExcerpt(mount.description).toLowerCase().includes(needle)
  );
};

/** The mount list of the Admin Workspace: search, then a table with a menu on each row. */
export function MountList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const applied = searchParams.get(SEARCH_PARAM) ?? '';
  const [text, setText] = useState(applied);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const query = useQuery(adminMountsQuery);
  const deletion = useDeleteMount({
    // Focus lands on the heading, where the list starts.
    onDeleted: () => headingRef.current?.focus(),
  });

  // The search is part of the address, so Back, a reload and a shared link keep it.
  const apply = (value: string) => {
    const next = value.trim();
    router.replace(
      next
        ? `${pathname}?${SEARCH_PARAM}=${encodeURIComponent(next)}`
        : pathname
    );
  };
  const clear = () => {
    setText('');
    apply('');
  };

  const mounts = query.data ?? [];
  const rows = applied
    ? mounts.filter((mount) => matches(mount, applied))
    : mounts;

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex items-center justify-between gap-4">
        <h1 ref={headingRef} tabIndex={-1} className="font-heading text-lg">
          Mounts
        </h1>
        <Button nativeButton={false} render={<Link href={NEW_MOUNT_PATH} />}>
          <IconPlus data-icon="inline-start" />
          Add mount
        </Button>
      </div>

      {query.isPending && <ListSkeleton label="Loading mounts" />}

      {query.isError && (
        <Alert variant="destructive">
          <AlertDescription>Couldn't load the mounts.</AlertDescription>
          <AlertAction>
            <Button
              variant="outline"
              size="sm"
              disabled={query.isRefetching}
              onClick={() => void query.refetch()}
            >
              {query.isRefetching ? 'Retrying…' : 'Retry'}
            </Button>
          </AlertAction>
        </Alert>
      )}

      {query.isSuccess && (
        <div className="flex flex-col gap-3">
          <form
            role="search"
            className="flex"
            onSubmit={(event) => {
              event.preventDefault();
              apply(text);
            }}
          >
            <Input
              aria-label="Search mounts"
              placeholder="Name or description"
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <Button type="submit" variant="outline" className="px-4">
              <IconSearch aria-hidden data-icon="inline-start" />
              Search
            </Button>
          </form>

          <div className="flex items-center gap-3">
            <p aria-live="polite" className="text-sm text-muted-foreground">
              {applied
                ? `${rows.length} of ${mounts.length} mounts match “${applied}”`
                : `${mounts.length} ${mounts.length === 1 ? 'mount' : 'mounts'}`}
            </p>
            {applied && (
              <Button variant="ghost" size="sm" onClick={clear}>
                Clear
              </Button>
            )}
          </div>

          {rows.length === 0 ? (
            <p className="border p-8 text-center text-sm text-muted-foreground">
              {applied ? 'No mounts match your search.' : 'No mounts yet.'}
            </p>
          ) : (
            <div className="border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Used by</TableHead>
                    <TableHead className="w-12">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((mount) => (
                    <MountRow
                      key={mount.id}
                      mount={mount}
                      onDelete={() => deletion.open(mount)}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      )}

      <DeleteMountDialog deletion={deletion} />
    </div>
  );
}

type MountRowProps = { mount: AdminMount; onDelete: () => void };

function MountRow({ mount, onDelete }: MountRowProps) {
  const router = useRouter();
  return (
    <TableRow>
      <TableCell className="font-medium">
        <Link href={editMountPath(mount.id)} className="hover:underline">
          {mount.name}
        </Link>
      </TableCell>
      <TableCell className="max-w-md truncate text-muted-foreground">
        {mountExcerpt(mount.description)}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {mount.gearCount}
      </TableCell>
      <TableCell>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Actions for ${mount.name}`}
              />
            }
          >
            <IconDots aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={() => router.push(editMountPath(mount.id))}
            >
              <IconPencil />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onDelete}>
              <IconTrash />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}
