'use client';

import { IconCamera, IconSearch } from '@tabler/icons-react';
import { useRef, useState, type RefObject } from 'react';

import type { FilmProcess, FilmType } from '@roll-bound/contracts';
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

import { FilmStockTable } from '#/features/film-stocks/components/film-stock-table';
import {
  FILM_PROCESS_LABELS,
  FILM_TYPE_LABELS,
} from '#/features/film-stocks/constants/film-stocks.constants';
import { useFilmStockList } from '#/features/film-stocks/hooks/use-film-stock-list';
import { useFilmStockStatus } from '#/features/film-stocks/hooks/use-film-stock-status';
import {
  availableValues,
  boxIsoKey,
  boxIsoLabel,
  DEFAULT_FILM_STOCK_FILTERS,
  filmStockFormatOptions,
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
  const actions = useFilmStockStatus();
  const searchRef = useRef<HTMLInputElement>(null);
  const formatOptions = filmStockFormatOptions(list.sourceStocks);
  const clear = () => {
    list.apply(DEFAULT_FILM_STOCK_FILTERS);
    searchRef.current?.focus();
  };

  return (
    <div className="flex flex-col">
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
                  !list.filters.search &&
                  !list.filters.filmType &&
                  !list.filters.format &&
                  !list.filters.boxIso &&
                  !list.filters.process
                    ? 'invisible'
                    : undefined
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
                    aria-label={list.catalog ? 'Status' : 'Source'}
                    className="flex gap-1"
                  >
                    {list.tabs.map(({ value, label, selected, count }) => (
                      <Button
                        key={value}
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
                    {availableValues(
                      list.sourceStocks.flatMap((stock) =>
                        stock.filmType ? [stock.filmType] : []
                      )
                    ).length > 1 && (
                      <FilmStockFilter
                        label="Filter by film type"
                        value={list.filters.filmType || 'all'}
                        options={[
                          { value: 'all', label: 'Type: All' },
                          ...availableValues(
                            list.sourceStocks.flatMap((stock) =>
                              stock.filmType ? [stock.filmType] : []
                            )
                          ).map((value) => ({
                            value,
                            label: `Type: ${FILM_TYPE_LABELS[value as FilmType]}`,
                          })),
                        ]}
                        onChange={(value) =>
                          list.apply({
                            ...list.filters,
                            filmType: value === 'all' ? '' : value,
                          })
                        }
                      />
                    )}
                    {formatOptions.length > 1 && (
                      <FilmStockFilter
                        label="Filter by format"
                        value={list.filters.format || 'all'}
                        options={[
                          { value: 'all', label: 'Format: All' },
                          ...formatOptions.map((option) => ({
                            value: option.value,
                            label: `Format: ${option.label}`,
                          })),
                        ]}
                        onChange={(value) =>
                          list.apply({
                            ...list.filters,
                            format: value === 'all' ? '' : value,
                          })
                        }
                      />
                    )}
                    {availableValues(
                      list.sourceStocks.flatMap((stock) =>
                        stock.boxIso ? [boxIsoKey(stock)] : []
                      )
                    ).length > 1 && (
                      <FilmStockFilter
                        label="Filter by Box ISO"
                        value={list.filters.boxIso || 'all'}
                        options={[
                          { value: 'all', label: 'ISO: All' },
                          ...availableValues(
                            list.sourceStocks.flatMap((stock) =>
                              stock.boxIso ? [boxIsoKey(stock)] : []
                            )
                          ).map((value) => ({
                            value,
                            label: `ISO: ${boxIsoLabel(list.sourceStocks.find((stock) => boxIsoKey(stock) === value)!)}`,
                          })),
                        ]}
                        onChange={(value) =>
                          list.apply({
                            ...list.filters,
                            boxIso: value === 'all' ? '' : value,
                          })
                        }
                      />
                    )}
                    {availableValues(
                      list.sourceStocks.flatMap((stock) =>
                        stock.processRecommendations.map(
                          (recommendation) => recommendation.process
                        )
                      )
                    ).length > 1 && (
                      <FilmStockFilter
                        label="Filter by process"
                        value={list.filters.process || 'all'}
                        options={[
                          { value: 'all', label: 'Process: All' },
                          ...availableValues(
                            list.sourceStocks.flatMap((stock) =>
                              stock.processRecommendations.map(
                                (recommendation) => recommendation.process
                              )
                            )
                          ).map((value) => ({
                            value,
                            label: `Process: ${FILM_PROCESS_LABELS[value as FilmProcess]}`,
                          })),
                        ]}
                        onChange={(value) =>
                          list.apply({
                            ...list.filters,
                            process: value === 'all' ? '' : value,
                          })
                        }
                      />
                    )}
                    {!list.catalog && list.filters.source === 'mine' && (
                      <Button
                        variant="ghost"
                        aria-pressed={list.filters.showArchived}
                        className="aria-pressed:bg-background"
                        onClick={() =>
                          list.apply({
                            ...list.filters,
                            showArchived: !list.filters.showArchived,
                          })
                        }
                      >
                        Show archived
                      </Button>
                    )}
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
                  description={
                    list.catalog
                      ? 'Add a catalog stock to see it here.'
                      : 'Add your own to see it here.'
                  }
                />
              ) : list.rows.length ? (
                <FilmStockTable
                  stocks={list.rows}
                  catalog={list.catalog}
                  actions={actions}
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
