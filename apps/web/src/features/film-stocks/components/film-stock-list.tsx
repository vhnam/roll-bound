'use client';

import { IconCamera } from '@tabler/icons-react';
import { useRef } from 'react';

import { ArchiveStockDialog } from '#/features/film-stocks/components/archive-stock-dialog';
import { FilmStockTable } from '#/features/film-stocks/components/film-stock-table';
import {
  filmStockTabId,
  restoreButtonId,
} from '#/features/film-stocks/constants/film-stocks.constants';
import { useFilmStockList } from '#/features/film-stocks/hooks/use-film-stock-list';
import { useFilmStockStatus } from '#/features/film-stocks/hooks/use-film-stock-status';
import {
  DEFAULT_FILM_STOCK_FILTERS,
  filmStockFilterOptions,
  hasActiveFilters,
} from '#/features/film-stocks/lib/film-stock-inventory';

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

const FILM_STOCK_NOUN = { one: 'film stock', many: 'film stocks' };

export function FilmStockList() {
  const list = useFilmStockList();
  const showsArchived = list.rules.showsRestorable(list.filters);
  const actions = useFilmStockStatus({ fadeRestored: showsArchived });
  const rowActions = useRestoreFocus({
    enabled: showsArchived,
    items: list.stocks,
    rows: list.rows,
    actions,
    tabId: filmStockTabId,
    restoreButtonId,
  });
  const searchRef = useRef<HTMLInputElement>(null);
  const filterOptions = filmStockFilterOptions(list.sourceStocks);
  const clear = () => {
    list.apply(DEFAULT_FILM_STOCK_FILTERS);
    searchRef.current?.focus();
  };

  return (
    <div className="flex flex-col">
      <ArchiveStockDialog actions={actions} />
      <ListHeader title={list.workspace.listTitle}>
        <AddLinkButton
          href={`${list.workspace.listPath}/new`}
          label={list.workspace.addLabel}
        />
      </ListHeader>
      <div className="flex flex-col gap-4 p-6">
        {list.query.isPending && <ListSkeleton label="Loading film stocks" />}
        {list.query.isError && (
          <ListLoadError
            message="Couldn't load film stocks."
            isRetrying={list.query.isRefetching}
            onRetry={() => void list.query.refetch()}
          />
        )}
        {list.query.isSuccess && (
          <div className="flex animate-in flex-col gap-3 duration-200 fade-in-0 motion-reduce:animate-none">
            <ListSearch
              key={list.filters.search}
              label="Search film stocks"
              placeholder="Brand, name or manufacturer"
              applied={list.filters.search}
              inputRef={searchRef}
              onApply={(search) => list.apply({ ...list.filters, search })}
            />

            <CatalogResultsLine
              noun={FILM_STOCK_NOUN}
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
                    {filterOptions.map(({ key, label, options }) => (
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
                    ))}
                    <ListSortMenu
                      value={list.filters.sort}
                      direction={list.filters.direction}
                      options={[
                        { value: 'title', label: 'Title' },
                        { value: 'boxIso', label: 'ISO' },
                        {
                          value: 'productionStatus',
                          label: 'Production status',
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
                icon={<IconCamera aria-hidden />}
                noun={FILM_STOCK_NOUN}
                isArchivedEmpty={
                  showsArchived && list.sourceStocks.length === 0
                }
                archivedDescription="Stocks you archive show up here."
                isEmpty={list.stocks.length === 0}
                emptyDescription={list.rules.emptyDescription}
                hasRows={list.rows.length > 0}
                onClear={clear}
              >
                <FilmStockTable stocks={list.rows} actions={rowActions} />
              </CatalogListContent>
            </ListFrame>
          </div>
        )}
      </div>
    </div>
  );
}
