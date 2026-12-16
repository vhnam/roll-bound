'use client';

import {
  IconBuildingStore,
  IconStar,
  IconStarFilled,
} from '@tabler/icons-react';
import { useRef } from 'react';

import { Button } from '@roll-bound/ui/components/button';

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
import {
  CatalogListContent,
  CatalogResultsLine,
} from '#/shared/components/list/catalog-results';
import { CatalogTabs } from '#/shared/components/list/catalog-tabs';
import { ListFilter } from '#/shared/components/list/list-filter';
import { ListFrame } from '#/shared/components/list/list-frame';
import { ListHeader } from '#/shared/components/list/list-header';
import { ListLoadError } from '#/shared/components/list/list-load-error';
import { ListSearch } from '#/shared/components/list/list-search';
import { ListSkeleton } from '#/shared/components/list/list-skeleton';
import { ListSortMenu } from '#/shared/components/list/list-sort-menu';
import { useRestoreFocus } from '#/shared/hooks/use-restore-focus';

const LAB_NOUN = { one: 'lab', many: 'labs' };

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

            <CatalogResultsLine
              noun={LAB_NOUN}
              shown={list.rows.length}
              total={list.labs.length}
              search={list.filters.search}
              canClear={hasActiveFilters(list.filters)}
              onClear={clear}
            />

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
              <CatalogListContent
                icon={icon}
                noun={LAB_NOUN}
                isArchivedEmpty={showsArchived && list.sourceLabs.length === 0}
                archivedDescription="Labs you archive show up here."
                isEmpty={list.labs.length === 0}
                emptyDescription={list.rules.emptyDescription}
                hasRows={list.rows.length > 0}
                onClear={clear}
              >
                <LabTable
                  labs={list.rows}
                  actions={rowActions}
                  preference={hasStars ? preference : undefined}
                />
              </CatalogListContent>
            </ListFrame>
          </div>
        )}
      </div>
    </div>
  );
}
