'use client';

import { IconCamera, IconSearch } from '@tabler/icons-react';
import { useEffect, useRef, useState, type RefObject } from 'react';

import { Badge } from '@roll-bound/ui/components/badge';
import { Button } from '@roll-bound/ui/components/button';
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@roll-bound/ui/components/empty';
import { Input } from '@roll-bound/ui/components/input';
import { FilterCombobox } from '@roll-bound/ui/composed/filter-combobox';

import { ArchiveStockDialog } from '#/features/film-stocks/components/archive-stock-dialog';
import { FilmStockTable } from '#/features/film-stocks/components/film-stock-table';
import {
  filmStockTabId,
  restoreFilmStockId,
} from '#/features/film-stocks/constants/film-stocks.constants';
import { useFilmStockList } from '#/features/film-stocks/hooks/use-film-stock-list';
import { useFilmStockStatus } from '#/features/film-stocks/hooks/use-film-stock-status';
import {
  DEFAULT_FILM_STOCK_FILTERS,
  filmStockFilterOptions,
  hasActiveFilters,
} from '#/features/film-stocks/lib/film-stock-inventory';

import { AddLinkButton } from '#/shared/components/list/add-link-button';
import { EmptyList } from '#/shared/components/list/empty-list';
import { ListFrame } from '#/shared/components/list/list-frame';
import { ListHeader } from '#/shared/components/list/list-header';
import { ListLoadError } from '#/shared/components/list/list-load-error';
import { ListSkeleton } from '#/shared/components/list/list-skeleton';
import { ListSortMenu } from '#/shared/components/list/list-sort-menu';

type FilterOption = { value: string; label: string };

function FilmStockSearch({
  applied,
  inputRef,
  onApply,
}: {
  applied: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onApply: (search: string) => void;
}) {
  const [text, setText] = useState(applied);
  return (
    <form
      role="search"
      className="flex"
      onSubmit={(event) => {
        event.preventDefault();
        onApply(text.trim());
      }}
    >
      <Input
        ref={inputRef}
        aria-label="Search film stocks"
        placeholder="Brand, name or manufacturer"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <Button type="submit" variant="outline" className="px-4">
        <IconSearch aria-hidden data-icon="inline-start" />
        Search
      </Button>
    </form>
  );
}

function FilmStockFilter({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
}) {
  const triggerLabel =
    options.find((option) => option.value === value)?.label ?? label;
  const searchLabel = label.replace(/^Filter by /, 'Search ');
  return (
    <FilterCombobox
      triggerLabel={triggerLabel}
      title={label}
      searchLabel={searchLabel}
      options={options}
      value={value}
      onValueChange={onChange}
    />
  );
}

export function FilmStockList() {
  const list = useFilmStockList();
  const showsArchived =
    list.rules.scope === 'personal' && list.filters.source === 'archived';
  const actions = useFilmStockStatus({ fadeRestored: showsArchived });
  // The row to focus once each restored row has gone.
  const nextRows = useRef(new Map<string, string | undefined>());
  const changeStatus: typeof actions.changeStatus = (stock) => {
    if (showsArchived) {
      const index = list.rows.findIndex((row) => row.id === stock.id);
      nextRows.current.set(
        stock.id,
        (list.rows[index + 1] ?? list.rows[index - 1])?.id
      );
    }
    actions.changeStatus(stock);
  };
  useEffect(() => {
    const id = actions.restored;
    if (!id || !nextRows.current.has(id)) return;
    if (list.rows.some((row) => row.id === id)) return;
    const next = nextRows.current.get(id);
    nextRows.current.delete(id);
    const target =
      (next && document.getElementById(restoreFilmStockId(next))) ||
      document.getElementById(filmStockTabId('archived'));
    target?.focus();
  }, [actions.restored, list.rows]);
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
            <FilmStockSearch
              key={list.filters.search}
              applied={list.filters.search}
              inputRef={searchRef}
              onApply={(search) => list.apply({ ...list.filters, search })}
            />

            <div className="flex items-center gap-3">
              <p aria-live="polite" className="text-sm text-muted-foreground">
                {list.filters.search
                  ? `${list.rows.length} of ${list.stocks.length} film stocks match “${list.filters.search}”`
                  : `${list.rows.length} ${list.rows.length === 1 ? 'film stock' : 'film stocks'}`}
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
                  <div
                    role="group"
                    aria-label={list.rules.tabs.label}
                    className="flex gap-1"
                  >
                    {list.tabs.map(({ value, label, selected, count }) => (
                      <Button
                        key={value}
                        id={filmStockTabId(value)}
                        variant="ghost"
                        aria-pressed={selected}
                        className="text-foreground/70 aria-pressed:bg-background aria-pressed:font-semibold aria-pressed:text-foreground"
                        onClick={() => list.selectTab(value)}
                      >
                        {label}{' '}
                        <Badge variant={selected ? 'default' : 'secondary'}>
                          {count}
                        </Badge>
                      </Button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {filterOptions.map(({ key, label, options }) => (
                      <FilmStockFilter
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
              {list.stocks.length === 0 ? (
                <EmptyList
                  icon={<IconCamera aria-hidden />}
                  title="No film stocks yet"
                  description={list.rules.emptyDescription}
                />
              ) : showsArchived && list.sourceStocks.length === 0 ? (
                <EmptyList
                  icon={<IconCamera aria-hidden />}
                  title="No archived film stocks"
                  description="Stocks you archive show up here."
                />
              ) : list.rows.length ? (
                <FilmStockTable
                  stocks={list.rows}
                  actions={{ ...actions, changeStatus }}
                />
              ) : (
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <IconCamera aria-hidden />
                    </EmptyMedia>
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
