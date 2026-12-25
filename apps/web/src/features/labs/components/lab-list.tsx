'use client';

import {
  IconBuildingStore,
  IconStar,
  IconStarFilled,
} from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

import { Button } from '@roll-bound/ui/components/button';

import { LabArchiveDialog } from '#/features/labs/components/lab-archive-dialog';
import { LabTable } from '#/features/labs/components/lab-table';
import {
  labTabId,
  restoreLabButtonId,
} from '#/features/labs/constants/labs.constants';
import { useLabList } from '#/features/labs/hooks/use-lab-list';
import { useLabPreference } from '#/features/labs/hooks/use-lab-preference';
import { useLabStatus } from '#/features/labs/hooks/use-lab-status';
import { useLabText } from '#/features/labs/hooks/use-lab-workspace';
import {
  DEFAULT_LAB_FILTERS,
  hasActiveFilters,
} from '#/features/labs/lib/lab-inventory';

import { AddLinkButton } from '#/shared/components/list/add-link-button';
import {
  CatalogListContent,
  CatalogResultsLine,
  catalogListState,
} from '#/shared/components/list/catalog-results';
import { CatalogTabs } from '#/shared/components/list/catalog-tabs';
import { ListFrame } from '#/shared/components/list/list-frame';
import { ListHeader } from '#/shared/components/list/list-header';
import { ListLoadError } from '#/shared/components/list/list-load-error';
import { ListSearch } from '#/shared/components/list/list-search';
import { ListSkeleton } from '#/shared/components/list/list-skeleton';
import { ListSortMenu } from '#/shared/components/list/list-sort-menu';
import { useRestoreFocus } from '#/shared/hooks/use-restore-focus';

export function LabList() {
  const translate = useTranslations('labs');
  const text = useLabText();
  const noun = { one: translate('nounOne'), many: translate('nounMany') };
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
      <LabArchiveDialog actions={actions} />
      <ListHeader title={text.listTitle}>
        <AddLinkButton
          href={`${list.workspace.listPath}/new`}
          label={text.addLabel}
        />
      </ListHeader>
      <div className="flex flex-col gap-4 p-6">
        {list.query.isPending && <ListSkeleton label={translate('loading')} />}
        {list.query.isError && (
          <ListLoadError
            message={translate('loadFailed')}
            isRetrying={list.query.isRefetching}
            onRetry={() => void list.query.refetch()}
          />
        )}
        {list.query.isSuccess && (
          <div className="flex animate-in flex-col gap-3 duration-200 fade-in-0 motion-reduce:animate-none">
            <ListSearch
              key={list.filters.search}
              label={translate('searchLabel')}
              placeholder={translate('searchPlaceholder')}
              applied={list.filters.search}
              inputRef={searchRef}
              onApply={(search) => list.apply({ ...list.filters, search })}
            />

            <CatalogResultsLine
              noun={noun}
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
                        {translate('favoritesOnly')}
                      </Button>
                    )}
                    <ListSortMenu
                      value={list.filters.sort}
                      direction={list.filters.direction}
                      options={[
                        { value: 'name', label: translate('sortName') },
                        { value: 'city', label: translate('sortCity') },
                        ...(hasStars
                          ? [
                              {
                                value: 'favorites' as const,
                                label: translate('sortFavorites'),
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
                noun={noun}
                state={catalogListState({
                  isArchivedEmpty:
                    showsArchived && list.sourceLabs.length === 0,
                  total: list.labs.length,
                  shown: list.rows.length,
                })}
                archivedDescription={translate('archivedDescription')}
                emptyDescription={text.emptyDescription}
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
