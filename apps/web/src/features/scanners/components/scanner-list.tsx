'use client';
import { IconCamera, IconDots } from '@tabler/icons-react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useRef } from 'react';

import { Badge } from '@roll-bound/ui/components/badge';
import { Button } from '@roll-bound/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@roll-bound/ui/components/dropdown-menu';
import { Spinner } from '@roll-bound/ui/components/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@roll-bound/ui/components/table';

import { ScannerArchiveDialog } from '#/features/scanners/components/scanner-archive-dialog';
import { useScannerStatus } from '#/features/scanners/hooks/use-scanner-status';
import { fetchScanners } from '#/features/scanners/queries/scanners.apis';

import { CatalogStatusButton } from '#/shared/components/catalog/catalog-status';
import { AddLinkButton } from '#/shared/components/list/add-link-button';
import {
  CatalogListContent,
  CatalogResultsLine,
} from '#/shared/components/list/catalog-results';
import { CatalogTabs } from '#/shared/components/list/catalog-tabs';
import { ListFrame } from '#/shared/components/list/list-frame';
import { ListHeader } from '#/shared/components/list/list-header';
import { ListLoadError } from '#/shared/components/list/list-load-error';
import { ListSearch } from '#/shared/components/list/list-search';
import { ListSkeleton } from '#/shared/components/list/list-skeleton';
import { ListSortMenu } from '#/shared/components/list/list-sort-menu';
import { useRestoreFocus } from '#/shared/hooks/use-restore-focus';
import {
  compareText,
  normalizeSearch,
  readCatalogQuery,
  writeCatalogQuery,
} from '#/shared/lib/catalog/catalog-query';
import {
  catalogTabs,
  personalScopeRules,
  catalogScopeRules,
} from '#/shared/lib/catalog/catalog-scope';

const noun = { one: 'scanner', many: 'scanners' };
export function ScannerList({ admin = false }: { admin?: boolean }) {
  const rules = admin ? catalogScopeRules : personalScopeRules;
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = {
    ...readCatalogQuery(new URLSearchParams(params.toString())),
    search: params.get('search') ?? '',
  };
  const apply = (next: typeof filters) => {
    const query = writeCatalogQuery(next, (values) => {
      if (next.search) values.set('search', next.search);
    });
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };
  const query = useQuery({
    queryKey: admin ? ['scanners', 'admin'] : ['scanners'],
    queryFn: ({ signal }) => fetchScanners(signal, admin),
  });
  const scanners = query.data ?? [];
  const rowsFor = (next: typeof filters) =>
    scanners
      .filter(
        (scanner) =>
          rules.isInScope(scanner, next) &&
          [scanner.name, scanner.description ?? ''].some((value) =>
            normalizeSearch(value).includes(normalizeSearch(next.search))
          )
      )
      .sort(
        (left, right) =>
          (next.direction === 'asc' ? 1 : -1) *
            compareText(left.name, right.name) ||
          left.id.localeCompare(right.id)
      );
  const rows = rowsFor(filters);
  const archived = !admin && filters.source === 'archived';
  const statusActions = useScannerStatus({ fadeRestored: archived });
  const tabId = (tab: string) => `scanner-tab-${tab}`;
  const restoreButtonId = (id: string) => `restore-scanner-${id}`;
  const actions = useRestoreFocus({
    enabled: archived,
    items: scanners,
    rows,
    actions: statusActions,
    tabId,
    restoreButtonId,
  });
  const searchRef = useRef<HTMLInputElement>(null);
  const clear = () => {
    apply({ ...filters, search: '' });
    searchRef.current?.focus();
  };
  return (
    <div className="flex flex-col">
      <ScannerArchiveDialog actions={actions} />
      <ListHeader title={admin ? 'Scanner catalog' : 'Scanners'}>
        <AddLinkButton
          href={admin ? '/admin/scanners/new' : '/film/scanners/new'}
          label={admin ? 'Add catalog scanner' : 'Add scanner'}
        />
      </ListHeader>
      <div className="flex flex-col gap-4 p-6">
        {query.isPending && <ListSkeleton label="Loading scanners" />}
        {query.isError && (
          <ListLoadError
            message="Couldn't load scanners."
            isRetrying={query.isRefetching}
            onRetry={() => void query.refetch()}
          />
        )}
        {query.isSuccess && (
          <div className="flex flex-col gap-3">
            <ListSearch
              key={filters.search}
              label="Search scanners"
              placeholder="Name or description"
              applied={filters.search}
              inputRef={searchRef}
              onApply={(search) => apply({ ...filters, search })}
            />
            <CatalogResultsLine
              noun={noun}
              shown={rows.length}
              total={scanners.length}
              search={filters.search}
              canClear={!!filters.search}
              onClear={clear}
            />
            <ListFrame
              toolbar={
                <>
                  <CatalogTabs
                    label={rules.tabs.label}
                    tabs={catalogTabs(
                      rules,
                      filters,
                      (next) => rowsFor(next).length
                    )}
                    tabId={tabId}
                    onSelect={(tab) => apply(rules.tabs.pick(filters, tab))}
                  />
                  <ListSortMenu
                    value="name"
                    direction={filters.direction}
                    options={[{ value: 'name', label: 'Name' }]}
                    onValueChange={() => {}}
                    onDirectionChange={(direction) =>
                      apply({ ...filters, direction })
                    }
                  />
                </>
              }
            >
              <CatalogListContent
                icon={<IconCamera aria-hidden />}
                noun={noun}
                isArchivedEmpty={
                  archived &&
                  !scanners.some((scanner) => rules.isInScope(scanner, filters))
                }
                archivedDescription="Scanners you archive show up here."
                isEmpty={scanners.length === 0}
                emptyDescription="Add your own to see it here."
                hasRows={rows.length > 0}
                onClear={clear}
              >
                <Table>
                  <TableHeader className="sr-only">
                    <TableRow>
                      <TableHead>Scanner</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((scanner) => (
                      <TableRow
                        key={scanner.id}
                        className={
                          actions.isLeaving(scanner.id)
                            ? 'opacity-0 transition-opacity duration-200 even:bg-muted/50'
                            : 'even:bg-muted/50'
                        }
                      >
                        <TableCell className="whitespace-normal">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{scanner.name}</span>
                            {scanner.scope === 'personal' && (
                              <Badge variant="secondary">Mine</Badge>
                            )}
                            {scanner.status === 'archived' && (
                              <Badge variant="outline">Archived</Badge>
                            )}
                            {actions.isUnconfirmed(scanner.id) && (
                              <Button
                                variant="link"
                                size="sm"
                                onClick={() => actions.checkAgain(scanner.id)}
                              >
                                Check again
                              </Button>
                            )}
                          </div>
                          {scanner.description && (
                            <p className="line-clamp-2 text-xs text-muted-foreground">
                              {scanner.description}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className={archived ? 'w-44' : 'w-12'}>
                          {(admin || scanner.scope === 'personal') && (
                            <div className="flex items-center justify-end gap-2">
                              {!admin && scanner.status === 'archived' && (
                                <CatalogStatusButton
                                  id={restoreButtonId(scanner.id)}
                                  status={scanner.status}
                                  aria-label={`Restore ${scanner.name}`}
                                  isPending={actions.isPending(scanner.id)}
                                  onClick={() => actions.changeStatus(scanner)}
                                />
                              )}
                              <DropdownMenu>
                                <DropdownMenuTrigger
                                  render={
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      aria-label={`Actions for ${scanner.name}`}
                                    />
                                  }
                                >
                                  {actions.isPending(scanner.id) ? (
                                    <Spinner aria-hidden />
                                  ) : (
                                    <IconDots />
                                  )}
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    disabled={actions.isPending(scanner.id)}
                                    render={
                                      <Link
                                        href={`${admin ? '/admin/scanners' : '/film/scanners'}/${scanner.id}/edit`}
                                      />
                                    }
                                  >
                                    Edit
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    disabled={actions.isPending(scanner.id)}
                                    onClick={() =>
                                      actions.changeStatus(scanner)
                                    }
                                  >
                                    {scanner.status === 'active'
                                      ? 'Archive'
                                      : 'Restore'}
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CatalogListContent>
            </ListFrame>
          </div>
        )}
      </div>
    </div>
  );
}
