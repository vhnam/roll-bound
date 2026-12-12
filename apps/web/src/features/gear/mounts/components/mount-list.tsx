'use client';

import { IconPlugConnected, IconSearch } from '@tabler/icons-react';
import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useRef, useState } from 'react';

import { Button } from '@roll-bound/ui/components/button';
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@roll-bound/ui/components/empty';
import { Input } from '@roll-bound/ui/components/input';

import { DeleteMountDialog } from '#/features/gear/mounts/components/delete-mount-dialog';
import { MountTable } from '#/features/gear/mounts/components/mount-table';
import { NEW_MOUNT_PATH } from '#/features/gear/mounts/constants/mounts.constants';
import { useDeleteMount } from '#/features/gear/mounts/hooks/use-delete-mount';
import { mountExcerpt } from '#/features/gear/mounts/lib/mount-excerpt';
import {
  type AdminMount,
  adminMountsQuery,
} from '#/features/gear/mounts/queries';

import { AddLinkButton } from '#/shared/components/list/add-link-button';
import { EmptyList } from '#/shared/components/list/empty-list';
import { ListHeader } from '#/shared/components/list/list-header';
import { ListLoadError } from '#/shared/components/list/list-load-error';
import { ListPagination } from '#/shared/components/list/list-pagination';
import { ListSkeleton } from '#/shared/components/list/list-skeleton';
import { paginate, readPaging, writePaging } from '#/shared/lib/list/paging';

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
      <ListHeader title="Mounts" headingRef={headingRef}>
        <AddLinkButton href={NEW_MOUNT_PATH} label="Add mount" />
      </ListHeader>
      <div className="flex flex-col gap-4 p-6">
        {query.isPending && <ListSkeleton label="Loading mounts" />}

        {query.isError && (
          <ListLoadError
            message="Couldn't load the mounts."
            isRetrying={query.isRefetching}
            onRetry={() => void query.refetch()}
          />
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
                <EmptyList
                  icon={<IconPlugConnected aria-hidden />}
                  title="No mounts yet"
                  description="Add the first mount for photographers to choose."
                />
              ) : rows.length === 0 ? (
                <NoMatches onClear={clear} />
              ) : (
                <MountTable mounts={paged.pageRows} onDelete={deletion.open} />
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
