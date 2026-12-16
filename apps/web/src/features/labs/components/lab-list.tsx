'use client';

import {
  IconBuildingStore,
  IconStar,
  IconStarFilled,
} from '@tabler/icons-react';
import { useRef } from 'react';

import { Button } from '@roll-bound/ui/components/button';
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@roll-bound/ui/components/empty';

import { LabTable } from '#/features/labs/components/lab-table';
import {
  labTabId,
  restoreLabButtonId,
} from '#/features/labs/constants/labs.constants';
import { useLabList } from '#/features/labs/hooks/use-lab-list';
import { useLabPreference } from '#/features/labs/hooks/use-lab-preference';
import { useLabStatus } from '#/features/labs/hooks/use-lab-status';
import {
  DEFAULT_LAB_FILTERS,
  hasActiveFilters,
  labFilterOptions,
} from '#/features/labs/lib/lab-inventory';

import { CatalogArchiveDialog } from '#/shared/components/catalog/catalog-archive-dialog';
import { AddLinkButton } from '#/shared/components/list/add-link-button';
import { CatalogTabs } from '#/shared/components/list/catalog-tabs';
import { EmptyList } from '#/shared/components/list/empty-list';
import { ListFilter } from '#/shared/components/list/list-filter';
import { ListFrame } from '#/shared/components/list/list-frame';
import { ListHeader } from '#/shared/components/list/list-header';
import { ListLoadError } from '#/shared/components/list/list-load-error';
import { ListSearch } from '#/shared/components/list/list-search';
import { ListSkeleton } from '#/shared/components/list/list-skeleton';
import { ListSortMenu } from '#/shared/components/list/list-sort-menu';
import { useRestoreFocus } from '#/shared/hooks/use-restore-focus';

export function LabList() {
  const list = useLabList();
  const showsArchived = list.rules.showsRestorable(list.filters);
  const actions = useLabStatus({ fadeRestored: showsArchived });
  const rowActions = useRestoreFocus({
    enabled: showsArchived,
    items: list.labs,
    rows: list.rows,
    actions,
    tabId: labTabId,
    restoreButtonId: restoreLabButtonId,
  });
  const labPreference = useLabPreference();
  const preference = {
    ...labPreference,
    toggleFavorite: (
      lab: Parameters<typeof labPreference.toggleFavorite>[0]
    ) => {
      list.keepUnstarred(lab);
      return labPreference.toggleFavorite(lab);
    },
  };
  // Stars belong to the caller, so the admin catalog has none.
  const hasStars = list.rules.scope === 'personal';
  const searchRef = useRef<HTMLInputElement>(null);
  const clear = () => {
    list.apply(DEFAULT_LAB_FILTERS);
    searchRef.current?.focus();
  };
  const icon = <IconBuildingStore aria-hidden />;

  return (
    <div className="flex flex-col">
      {/* Opens only in a workspace that confirms archiving. The roll count comes with roll links. */}
      <CatalogArchiveDialog
        open={actions.confirming !== null}
        title={actions.confirming?.name ?? ''}
        choice="lab choice"
        onCancel={actions.cancelArchive}
        onConfirm={actions.confirmArchive}
      />
      <ListHeader title={list.workspace.listTitle}>
        <AddLinkButton
          href={`${list.workspace.listPath}/new`}
          label={list.workspace.addLabel}
        />
      </ListHeader>
      <div className="flex flex-col gap-4 p-6">
        {list.query.isPending && <ListSkeleton label="Loading labs" />}
        {list.query.isError && (
          <ListLoadError
            message="Couldn't load labs."
            isRetrying={list.query.isRefetching}
            onRetry={() => void list.query.refetch()}
          />
        )}
        {list.query.isSuccess && (
          <div className="flex animate-in flex-col gap-3 duration-200 fade-in-0 motion-reduce:animate-none">
            <ListSearch
              key={list.filters.search}
              label="Search labs"
              placeholder="Name, city or country"
              applied={list.filters.search}
              inputRef={searchRef}
              onApply={(search) => list.apply({ ...list.filters, search })}
            />

            <div className="flex items-center gap-3">
              <p aria-live="polite" className="text-sm text-muted-foreground">
                {list.filters.search
                  ? `${list.rows.length} of ${list.labs.length} labs match “${list.filters.search}”`
                  : `${list.rows.length} ${list.rows.length === 1 ? 'lab' : 'labs'}`}
              </p>
              <Button
                variant="ghost"
                size="sm"
                aria-label="Clear filters"
                className={
                  hasActiveFilters(list.filters) ? undefined : 'invisible'
                }
                onClick={clear}
              >
                Clear
              </Button>
            </div>

            <ListFrame
              toolbar={
                <>
                  <CatalogTabs
                    label={list.rules.tabs.label}
                    tabs={list.tabs}
                    tabId={labTabId}
                    onSelect={list.selectTab}
                  />
                  <div className="flex flex-wrap items-center gap-1">
                    {labFilterOptions(list.sourceLabs).map(
                      ({ key, label, options }) => (
                        <ListFilter
                          key={key}
                          label={label}
                          value={list.filters[key] || 'all'}
                          options={options}
                          onChange={(value) =>
                            list.apply({
                              ...list.filters,
                              [key]: value === 'all' ? '' : value,
                            })
                          }
                        />
                      )
                    )}
                    {hasStars && (
                      <Button
                        variant="ghost"
                        aria-pressed={list.filters.favoritesOnly}
                        className="aria-pressed:bg-background"
                        onClick={() =>
                          list.apply({
                            ...list.filters,
                            favoritesOnly: !list.filters.favoritesOnly,
                          })
                        }
                      >
                        {list.filters.favoritesOnly ? (
                          <IconStarFilled
                            data-icon="inline-start"
                            className="text-primary"
                          />
                        ) : (
                          <IconStar data-icon="inline-start" />
                        )}
                        Favorites only
                      </Button>
                    )}
                    <ListSortMenu
                      value={list.filters.sort}
                      direction={list.filters.direction}
                      options={[
                        { value: 'name', label: 'Name' },
                        { value: 'city', label: 'City' },
                        ...(hasStars
                          ? [
                              {
                                value: 'favorites' as const,
                                label: 'Favorites first',
                              },
                            ]
                          : []),
                      ]}
                      onValueChange={(sort) =>
                        list.apply({ ...list.filters, sort })
                      }
                      onDirectionChange={(direction) =>
                        list.apply({ ...list.filters, direction })
                      }
                    />
                  </div>
                </>
              }
            >
              {showsArchived && list.sourceLabs.length === 0 ? (
                <EmptyList
                  icon={icon}
                  title="No archived labs"
                  description="Labs you archive show up here."
                />
              ) : list.labs.length === 0 ? (
                <EmptyList
                  icon={icon}
                  title="No labs yet"
                  description={list.rules.emptyDescription}
                />
              ) : list.rows.length ? (
                <LabTable
                  labs={list.rows}
                  actions={rowActions}
                  preference={hasStars ? preference : undefined}
                />
              ) : (
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">{icon}</EmptyMedia>
                    <EmptyTitle>No matches</EmptyTitle>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button variant="outline" size="sm" onClick={clear}>
                      Clear filters
                    </Button>
                  </EmptyContent>
                </Empty>
              )}
            </ListFrame>
          </div>
        )}
      </div>
    </div>
  );
}
