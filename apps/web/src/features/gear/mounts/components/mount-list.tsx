'use client';

import {
  IconDots,
  IconPlugConnected,
  IconPlus,
  IconSearch,
} from '@tabler/icons-react';
import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@roll-bound/ui/components/dropdown-menu';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@roll-bound/ui/components/empty';
import { Input } from '@roll-bound/ui/components/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@roll-bound/ui/components/table';

import { DeleteMountDialog } from '#/features/gear/mounts/components/delete-mount-dialog';
import {
  editMountPath,
  NEW_MOUNT_PATH,
} from '#/features/gear/mounts/constants/mounts.constants';
import { useDeleteMount } from '#/features/gear/mounts/hooks/use-delete-mount';
import { mountExcerpt } from '#/features/gear/mounts/lib/mount-excerpt';
import {
  type AdminMount,
  adminMountsQuery,
} from '#/features/gear/mounts/queries';
import { ListPagination } from '#/shared/components/list-pagination';
import { ListSkeleton } from '#/shared/components/list-skeleton';
import { paginate, readPaging, writePaging } from '#/shared/lib/paging';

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
  const searchRef = useRef<HTMLInputElement>(null);
  const query = useQuery(adminMountsQuery);
  const deletion = useDeleteMount({
    // Focus lands on the heading, where the list starts.
    onDeleted: () => headingRef.current?.focus(),
  });

  // The search, page and page size are part of the address, so Back, a reload and a shared link keep them.
  const paging = readPaging(searchParams);
  const go = (search: string, view: { page: number; pageSize: number }) => {
    const params = new URLSearchParams();
    if (search) params.set(SEARCH_PARAM, search);
    writePaging(params, view);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  };
  // A new search starts again at page 1.
  const apply = (value: string) => go(value.trim(), { ...paging, page: 1 });
  const clear = () => {
    setText('');
    apply('');
    searchRef.current?.focus();
  };

  const mounts = query.data ?? [];
  const rows = applied
    ? mounts.filter((mount) => matches(mount, applied))
    : mounts;
  const paged = {
    ...paginate(rows, paging),
    setPage: (page: number) => go(applied, { ...paging, page }),
    setPageSize: (pageSize: number) => go(applied, { page: 1, pageSize }),
  };

  return (
    <div className="flex flex-col">
      {/* Sticky, as the header of the add and edit screens is, so Add mount stays in reach. */}
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b bg-background px-6 py-3">
        <h1 ref={headingRef} tabIndex={-1} className="font-heading text-lg">
          Mounts
        </h1>
        <Button nativeButton={false} render={<Link href={NEW_MOUNT_PATH} />}>
          <IconPlus data-icon="inline-start" />
          Add mount
        </Button>
      </div>
      <div className="flex flex-col gap-4 p-6">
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
          // Fades in, so the list does not pop in after a load.
          <div className="flex animate-in flex-col gap-3 duration-200 fade-in-0 motion-reduce:animate-none">
            <form
              role="search"
              className="flex"
              onSubmit={(event) => {
                event.preventDefault();
                apply(text);
              }}
            >
              <Input
                ref={searchRef}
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
              {/* Always laid out, so the list does not move when it appears. */}
              <Button
                variant="ghost"
                size="sm"
                aria-label="Clear search"
                className={cn(!applied && 'invisible')}
                onClick={clear}
              >
                Clear
              </Button>
            </div>

            <div className="border bg-card">
              {mounts.length === 0 ? (
                <NoMounts />
              ) : rows.length === 0 ? (
                <NoMatches onClear={clear} />
              ) : (
                <Table>
                  <TableHeader>
                    {/* The primary tint of a list's header, as on the camera list's filter bar. */}
                    <TableRow className="border-l-2 border-l-primary bg-primary/10 text-foreground/70 hover:bg-primary/10">
                      <TableHead className="font-semibold text-foreground">
                        Name
                      </TableHead>
                      <TableHead className="font-semibold text-foreground">
                        Description
                      </TableHead>
                      <TableHead className="w-36 min-w-36 font-semibold text-foreground">
                        Used by
                      </TableHead>
                      <TableHead className="w-12">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paged.pageRows.map((mount) => (
                      <MountRow
                        key={mount.id}
                        mount={mount}
                        onDelete={() => deletion.open(mount)}
                      />
                    ))}
                  </TableBody>
                </Table>
              )}
              <ListPagination paging={paged} />
            </div>
          </div>
        )}

        <DeleteMountDialog deletion={deletion} />
      </div>
    </div>
  );
}

/** First use: no mounts at all, shown inside the list frame. */
function NoMounts() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <IconPlugConnected aria-hidden />
        </EmptyMedia>
        <EmptyTitle>No mounts yet</EmptyTitle>
        <EmptyDescription>
          Add the first mount for photographers to choose.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

function NoMatches({ onClear }: { onClear: () => void }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <IconPlugConnected aria-hidden />
        </EmptyMedia>
        <EmptyTitle>No matches</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" size="sm" onClick={onClear}>
          Clear search
        </Button>
      </EmptyContent>
    </Empty>
  );
}

type MountRowProps = { mount: AdminMount; onDelete: () => void };

function MountRow({ mount, onDelete }: MountRowProps) {
  const router = useRouter();
  return (
    <TableRow
      className="cursor-pointer even:bg-muted/50 focus-within:bg-primary/5 hover:bg-primary/5"
      onClick={(event) => {
        // The link and the menu (portaled, but its events bubble here) act on their own.
        if ((event.target as Element).closest('button, a, [role="menu"]'))
          return;
        router.push(editMountPath(mount.id));
      }}
    >
      <TableCell>
        <Link
          href={editMountPath(mount.id)}
          className="flex min-h-11 items-center py-1 font-medium hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {mount.name}
        </Link>
      </TableCell>
      <TableCell
        className="max-w-md truncate text-muted-foreground"
        title={mountExcerpt(mount.description)}
      >
        {mountExcerpt(mount.description)}
      </TableCell>
      {/* One width, so a count that changes shifts no column. */}
      <TableCell className="w-36 min-w-36 text-muted-foreground">
        {mount.gearCount > 0 ? `Used by ${mount.gearCount}` : 'Not used'}
      </TableCell>
      <TableCell className="w-12 text-right">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="size-11 text-muted-foreground hover:text-foreground aria-expanded:text-foreground"
                aria-label={`Actions for ${mount.name}`}
              />
            }
          >
            <IconDots />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-30">
            <DropdownMenuItem
              onClick={() => router.push(editMountPath(mount.id))}
            >
              Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={onDelete}>
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}
