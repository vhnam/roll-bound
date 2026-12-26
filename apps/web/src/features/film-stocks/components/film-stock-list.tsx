'use client';

import { IconPackages } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

import { ArchiveStockDialog } from '#/features/film-stocks/components/archive-stock-dialog';
import { FilmStockTable } from '#/features/film-stocks/components/film-stock-table';
import {
  filmStockTabId,
  restoreButtonId,
} from '#/features/film-stocks/constants/film-stocks.constants';
import { useFilmStockList } from '#/features/film-stocks/hooks/use-film-stock-list';
import { useFilmStockStatus } from '#/features/film-stocks/hooks/use-film-stock-status';
import { useFilmStockText } from '#/features/film-stocks/hooks/use-film-stock-workspace';
import {
  DEFAULT_FILM_STOCK_FILTERS,
  filmStockFilterOptions,
  hasActiveFilters,
} from '#/features/film-stocks/lib/film-stock-inventory';

import { AddLinkButton } from '#/shared/components/list/add-link-button';
import {
  CatalogListContent,
  CatalogResultsLine,
  catalogListState,
} from '#/shared/components/list/catalog-results';
import { CatalogTabs } from '#/shared/components/list/catalog-tabs';
import { ListFilter } from '#/shared/components/list/list-filter';
import { ListFrame } from '#/shared/components/list/list-frame';
import { ListHeader } from '#/shared/components/list/list-header';
import { ListLoadError } from '#/shared/components/list/list-load-error';
import { ListPagination } from '#/shared/components/list/list-pagination';
import { ListSearch } from '#/shared/components/list/list-search';
import { ListSkeleton } from '#/shared/components/list/list-skeleton';
import { ListSortMenu } from '#/shared/components/list/list-sort-menu';
import { useLabels } from '#/shared/hooks/use-labels';
import { useRestoreFocus } from '#/shared/hooks/use-restore-focus';

export function FilmStockList() {
  const translate = useTranslations('filmStocks');
  const labels = useLabels();
  const text = useFilmStockText();
  const noun = { one: translate('nounOne'), many: translate('nounMany') };
  const list = useFilmStockList();
  const showsArchived = list.rules.showsRestorable(list.filters);
  const actions = useFilmStockStatus({ fadeRestored: showsArchived });
  const rowActions = useRestoreFocus({
    enabled: showsArchived,
    items: list.stocks,
    rows: list.paging.pageRows,
    actions,
    tabId: filmStockTabId,
    restoreButtonId,
  });
  const searchRef = useRef<HTMLInputElement>(null);
  const filterOptions = filmStockFilterOptions(
    list.sourceStocks,
    labels,
    translate
  );
  const clear = () => {
    list.apply(DEFAULT_FILM_STOCK_FILTERS);
    searchRef.current?.focus();
  };

  return (
    <div className="flex flex-col">
      <ArchiveStockDialog actions={actions} />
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
              total={list.stocks.length}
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
                    tabId={filmStockTabId}
                    onSelect={list.selectTab}
                  />
                  <div className="flex flex-wrap items-center gap-1">
                    {filterOptions.map(
                      ({ key, label, searchLabel, options }) => (
                        <ListFilter
                          key={key}
                          label={label}
                          searchLabel={searchLabel}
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
                    <ListSortMenu
                      value={list.filters.sort}
                      direction={list.filters.direction}
                      options={[
                        { value: 'title', label: translate('sortTitle') },
                        { value: 'boxIso', label: translate('sortIso') },
                        {
                          value: 'productionStatus',
                          label: translate('sortProduction'),
                        },
                      ]}
                      onValueChange={(sort) =>
                        list.apply({
                          ...list.filters,
                          sort,
                        })
                      }
                      onDirectionChange={(direction) =>
                        list.apply({
                          ...list.filters,
                          direction,
                        })
                      }
                    />
                  </div>
                </>
              }
            >
              <CatalogListContent
                icon={<IconPackages aria-hidden />}
                noun={noun}
                state={catalogListState({
                  isArchivedEmpty:
                    showsArchived && list.sourceStocks.length === 0,
                  total: list.stocks.length,
                  shown: list.rows.length,
                })}
                archivedDescription={translate('archivedDescription')}
                emptyDescription={text.emptyDescription}
                onClear={clear}
              >
                <FilmStockTable
                  stocks={list.paging.pageRows}
                  actions={rowActions}
                />
                <ListPagination paging={list.paging} />
              </CatalogListContent>
            </ListFrame>
          </div>
        )}
      </div>
    </div>
  );
}
