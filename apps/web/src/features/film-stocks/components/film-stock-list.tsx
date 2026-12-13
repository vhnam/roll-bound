'use client';

import { IconCamera, IconSearch } from '@tabler/icons-react';
import { useRef, useState, type RefObject } from 'react';

import type { FilmProcess, FilmType } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@roll-bound/ui/components/empty';
import { Input } from '@roll-bound/ui/components/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@roll-bound/ui/components/select';

import { FilmStockTable } from '#/features/film-stocks/components/film-stock-table';
import {
  FILM_PROCESS_LABELS,
  FILM_SIZE_LABELS,
  FILM_TYPE_LABELS,
  NEW_FILM_STOCK_PATH,
} from '#/features/film-stocks/constants/film-stocks.constants';
import { useFilmStockList } from '#/features/film-stocks/hooks/use-film-stock-list';
import {
  availableValues,
  boxIsoKey,
  boxIsoLabel,
  DEFAULT_FILM_STOCK_FILTERS,
  type FilmStockSort,
} from '#/features/film-stocks/lib/film-stock-inventory';

import { AddLinkButton } from '#/shared/components/list/add-link-button';
import { EmptyList } from '#/shared/components/list/empty-list';
import { ListFrame } from '#/shared/components/list/list-frame';
import { ListHeader } from '#/shared/components/list/list-header';
import { ListLoadError } from '#/shared/components/list/list-load-error';
import { ListSkeleton } from '#/shared/components/list/list-skeleton';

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

function FilterSelect({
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
  const items = Object.fromEntries(
    options.map((option) => [option.value, option.label])
  );
  return (
    <Select
      items={items}
      value={value}
      onValueChange={(next) => next && onChange(next)}
    >
      <SelectTrigger aria-label={label} className="w-auto min-w-28">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function FilmStockList() {
  const list = useFilmStockList();
  const searchRef = useRef<HTMLInputElement>(null);
  const clear = () => {
    list.apply(DEFAULT_FILM_STOCK_FILTERS);
    searchRef.current?.focus();
  };

  return (
    <div className="flex flex-col">
      <ListHeader title="Film stocks">
        <AddLinkButton href={NEW_FILM_STOCK_PATH} label="Add film stock" />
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
                  <div role="group" aria-label="Source" className="flex gap-1">
                    {(
                      [
                        ['all', 'All'],
                        ['catalog', 'Catalog'],
                        ['mine', 'Mine'],
                      ] as const
                    ).map(([source, label]) => (
                      <Button
                        key={source}
                        variant="ghost"
                        aria-pressed={list.filters.source === source}
                        className="text-foreground/70 aria-pressed:bg-background aria-pressed:font-semibold aria-pressed:text-foreground"
                        onClick={() => list.apply({ ...list.filters, source })}
                      >
                        {label}{' '}
                        <span className="ml-1 tabular-nums">
                          {list.counts[source]}
                        </span>
                      </Button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {availableValues(
                      list.sourceStocks.flatMap((stock) =>
                        stock.filmType ? [stock.filmType] : []
                      )
                    ).length > 1 && (
                      <FilterSelect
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
                    {availableValues(
                      list.sourceStocks.flatMap((stock) => stock.formats)
                    ).length > 1 && (
                      <FilterSelect
                        label="Filter by format"
                        value={list.filters.format || 'all'}
                        options={[
                          { value: 'all', label: 'Format: All' },
                          ...availableValues(
                            list.sourceStocks.flatMap((stock) => stock.formats)
                          ).map((value) => ({
                            value,
                            label: `Format: ${FILM_SIZE_LABELS[value]}`,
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
                      <FilterSelect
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
                        stock.process ? [stock.process] : []
                      )
                    ).length > 1 && (
                      <FilterSelect
                        label="Filter by process"
                        value={list.filters.process || 'all'}
                        options={[
                          { value: 'all', label: 'Process: All' },
                          ...availableValues(
                            list.sourceStocks.flatMap((stock) =>
                              stock.process ? [stock.process] : []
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
                    {list.filters.source === 'mine' && (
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
                    <FilterSelect
                      label="Sort film stocks by"
                      value={list.filters.sort}
                      options={[
                        { value: 'title', label: 'Title' },
                        { value: 'boxIso', label: 'ISO' },
                        {
                          value: 'productionStatus',
                          label: 'Production status',
                        },
                      ]}
                      onChange={(value) =>
                        list.apply({
                          ...list.filters,
                          sort: value as FilmStockSort,
                        })
                      }
                    />
                    <FilterSelect
                      label="Sort direction"
                      value={list.filters.direction}
                      options={[
                        { value: 'asc', label: 'Ascending' },
                        { value: 'desc', label: 'Descending' },
                      ]}
                      onChange={(value) =>
                        list.apply({
                          ...list.filters,
                          direction: value as 'asc' | 'desc',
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
                  description="Add your own to see it here."
                />
              ) : list.rows.length ? (
                <FilmStockTable stocks={list.rows} />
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
