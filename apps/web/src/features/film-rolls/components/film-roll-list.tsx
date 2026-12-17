'use client';

import {
  IconChevronDown,
  IconFilter,
  IconPhoto,
  IconSearch,
} from '@tabler/icons-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useRef, useState, type RefObject } from 'react';

import { FILM_TYPES } from '@roll-bound/contracts';
import { Badge } from '@roll-bound/ui/components/badge';
import { Button } from '@roll-bound/ui/components/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@roll-bound/ui/components/collapsible';
import { Input } from '@roll-bound/ui/components/input';
import { FilterCombobox } from '@roll-bound/ui/composed/filter-combobox';
import { formatIsoMonth } from '@roll-bound/ui/lib/date';

import { FilmRollStockTable } from '#/features/film-rolls/components/film-roll-stock-table';
import { FilmRollTable } from '#/features/film-rolls/components/film-roll-table';
import { useRollList } from '#/features/film-rolls/hooks/use-film-rolls';
import {
  queryRolls,
  readRollFilters,
} from '#/features/film-rolls/lib/film-roll-inventory';

import { AddLinkButton } from '#/shared/components/list/add-link-button';
import { EmptyList } from '#/shared/components/list/empty-list';
import { ListFrame } from '#/shared/components/list/list-frame';
import { ListHeader } from '#/shared/components/list/list-header';
import { ListLoadError } from '#/shared/components/list/list-load-error';
import { ListSkeleton } from '#/shared/components/list/list-skeleton';
import { ListSortMenu } from '#/shared/components/list/list-sort-menu';

function FilmRollSearch({
  applied,
  inputRef,
  onApply,
}: {
  applied: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onApply: (value: string) => void;
}) {
  const [searchText, setSearchText] = useState(applied);
  return (
    <form
      role="search"
      className="flex"
      onSubmit={(event) => {
        event.preventDefault();
        onApply(searchText.trim());
      }}
    >
      <Input
        ref={inputRef}
        aria-label="Search film rolls"
        placeholder="Stock, short ID, lab, negative code or camera"
        value={searchText}
        onChange={(event) => setSearchText(event.target.value)}
      />
      <Button type="submit" variant="outline" className="px-4">
        <IconSearch aria-hidden data-icon="inline-start" />
        Search
      </Button>
    </form>
  );
}

export function FilmRollList() {
  const { isPending, isError, isRefetching, refetch, data } = useRollList();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filters = readRollFilters(params);
  const {
    search,
    status,
    stockId,
    view,
    expiry,
    before,
    format,
    type,
    digitized,
  } = filters;
  const { sort, direction } = filters;
  const typeLabels: Record<(typeof FILM_TYPES)[number], string> = {
    colorNegative: 'Color negative',
    blackAndWhiteNegative: 'Black-and-white negative',
    colorReversal: 'Color reversal',
    blackAndWhiteReversal: 'Black-and-white reversal',
    other: 'Other',
  };
  const searchRef = useRef<HTMLInputElement>(null);
  const added = new Set((params.get('added') ?? '').split(','));
  function apply(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    const query = next.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }
  const allRolls = data ?? [];
  const tabs = [
    { value: 'inStock', label: 'Available' },
    { value: 'loaded', label: 'Loaded' },
    { value: 'exposed', label: 'Exposed' },
    { value: 'sentToLab', label: 'Sent to lab' },
    { value: 'developed', label: 'Developed' },
    { value: 'discarded', label: 'Discarded' },
    { value: 'all', label: 'All' },
  ];
  const {
    rows: rolls,
    groups,
    options,
    statusCounts,
    activeCount,
    isFiltered,
  } = queryRolls(allRolls, filters);
  const { stocks, formats, expiryMonths } = options;
  const activeFilters = activeCount;
  // Starts open when the link carries a filter; after that only the button changes it.
  const [filtersOpen, setFiltersOpen] = useState(activeFilters > 0);
  const clear = () => {
    apply({
      search: null,
      digitized: null,
      stock: null,
      format: null,
      type: null,
      expiry: null,
      before: null,
    });
    searchRef.current?.focus();
  };
  return (
    <div className="flex flex-col">
      <ListHeader title="Film rolls">
        <AddLinkButton href="/film/rolls/new" label="Add rolls" />
      </ListHeader>
      <div className="flex flex-col gap-4 p-6">
        {isPending && <ListSkeleton label="Loading film rolls" />}
        {isError && (
          <ListLoadError
            message="Couldn't load film rolls."
            isRetrying={isRefetching}
            onRetry={() => void refetch()}
          />
        )}
        {data && (
          <div className="flex animate-in flex-col gap-3 duration-200 fade-in-0 motion-reduce:animate-none">
            <FilmRollSearch
              key={search}
              applied={search}
              inputRef={searchRef}
              onApply={(value) => apply({ search: value || null })}
            />
            <div className="flex h-8 items-center gap-3">
              <p
                aria-live="polite"
                className="truncate text-sm text-muted-foreground"
              >
                {search
                  ? `${rolls.length} of ${data?.length ?? 0} film rolls match “${search}”`
                  : `${rolls.length} ${rolls.length === 1 ? 'film roll' : 'film rolls'}`}
              </p>
              <Button
                variant="ghost"
                size="sm"
                aria-label="Clear filters"
                className={isFiltered ? undefined : 'invisible'}
                onClick={clear}
              >
                Clear
              </Button>
            </div>
            <ListFrame
              toolbar={
                <Collapsible
                  open={filtersOpen}
                  onOpenChange={setFiltersOpen}
                  className="flex w-full flex-col gap-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div
                      role="group"
                      aria-label="Status"
                      className="flex flex-wrap gap-1"
                    >
                      {tabs.map((tab) => (
                        <Button
                          key={tab.value}
                          variant="ghost"
                          aria-pressed={status === tab.value}
                          className="text-foreground/70 aria-pressed:bg-background aria-pressed:font-semibold aria-pressed:text-foreground"
                          onClick={() =>
                            apply({
                              status:
                                tab.value === 'inStock' ? null : tab.value,
                            })
                          }
                        >
                          {tab.label}{' '}
                          <Badge
                            variant={
                              status === tab.value ? 'default' : 'secondary'
                            }
                          >
                            {statusCounts[tab.value] ?? 0}
                          </Badge>
                        </Button>
                      ))}
                    </div>
                    <CollapsibleTrigger
                      render={<Button variant="outline" />}
                      className="group/filters"
                    >
                      <IconFilter aria-hidden data-icon="inline-start" />
                      Filters
                      {activeFilters > 0 && (
                        <Badge variant="default">{activeFilters}</Badge>
                      )}
                      <IconChevronDown
                        aria-hidden
                        data-icon="inline-end"
                        className="transition-transform group-data-panel-open/filters:rotate-180 motion-reduce:transition-none"
                      />
                    </CollapsibleTrigger>
                  </div>
                  <CollapsibleContent className="grid grid-cols-2 items-end gap-3 lg:grid-cols-4">
                    {status === 'inStock' && (
                      <FilterCombobox
                        className="w-full justify-start"
                        label="View"
                        triggerLabel={view === 'stock' ? 'By stock' : 'By roll'}
                        title="View available film"
                        searchLabel="Search views"
                        options={[
                          { value: 'roll', label: 'By roll' },
                          { value: 'stock', label: 'By stock' },
                        ]}
                        value={view}
                        onValueChange={(value) =>
                          apply({ view: value === 'roll' ? null : value })
                        }
                      />
                    )}
                    <FilterCombobox
                      className="w-full justify-start"
                      label="Digitized"
                      triggerLabel={
                        digitized === 'yes'
                          ? 'Yes'
                          : digitized === 'no'
                            ? 'No'
                            : 'All'
                      }
                      title="Filter by digitized status"
                      searchLabel="Search digitized status"
                      options={[
                        { value: 'all', label: 'All' },
                        { value: 'yes', label: 'Yes' },
                        { value: 'no', label: 'No' },
                      ]}
                      value={digitized}
                      onValueChange={(value) =>
                        apply({ digitized: value === 'all' ? null : value })
                      }
                    />
                    <FilterCombobox
                      className="w-full justify-start"
                      label="Stock"
                      triggerLabel={
                        stockId === 'all'
                          ? 'All'
                          : (stocks.find(([id]) => id === stockId)?.[1] ??
                            'All')
                      }
                      title="Filter by film stock"
                      searchLabel="Search film stocks"
                      options={[
                        { value: 'all', label: 'All' },
                        ...stocks.map(([value, label]) => ({
                          value,
                          label,
                        })),
                      ]}
                      value={stockId}
                      onValueChange={(value) =>
                        apply({ stock: value === 'all' ? null : value })
                      }
                    />
                    <FilterCombobox
                      className="w-full justify-start"
                      label="Format"
                      triggerLabel={format === 'all' ? 'All' : format}
                      title="Filter by format"
                      searchLabel="Search formats"
                      options={[
                        { value: 'all', label: 'All' },
                        ...formats.map((value) => ({
                          value,
                          label: value,
                        })),
                      ]}
                      value={format}
                      onValueChange={(value) =>
                        apply({ format: value === 'all' ? null : value })
                      }
                    />
                    <FilterCombobox
                      className="w-full justify-start"
                      label="Type"
                      triggerLabel={
                        type === 'all'
                          ? 'All'
                          : typeLabels[type as (typeof FILM_TYPES)[number]]
                      }
                      title="Filter by film type"
                      searchLabel="Search film types"
                      options={[
                        { value: 'all', label: 'All' },
                        ...FILM_TYPES.map((value) => ({
                          value,
                          label: typeLabels[value],
                        })),
                      ]}
                      value={type}
                      onValueChange={(value) =>
                        apply({ type: value === 'all' ? null : value })
                      }
                    />
                    <FilterCombobox
                      className="w-full justify-start"
                      label="Expiry"
                      triggerLabel={
                        (
                          {
                            expired: 'Expired',
                            expiresSoon: 'Expires soon',
                            notExpired: 'Not expired',
                            unknown: 'Unknown',
                          } as Record<string, string>
                        )[expiry] ?? 'All'
                      }
                      title="Filter by expiry status"
                      searchLabel="Search expiry status"
                      options={[
                        { value: 'all', label: 'All' },
                        { value: 'expired', label: 'Expired' },
                        { value: 'expiresSoon', label: 'Expires soon' },
                        { value: 'notExpired', label: 'Not expired' },
                        { value: 'unknown', label: 'Unknown' },
                      ]}
                      value={expiry}
                      onValueChange={(value) =>
                        apply({ expiry: value === 'all' ? null : value })
                      }
                    />
                    <FilterCombobox
                      className="w-full justify-start"
                      label="Expiry before"
                      triggerLabel={before ? formatIsoMonth(before) : 'Any'}
                      title="Filter by expiry before"
                      searchLabel="Search expiry months"
                      options={[
                        { value: '', label: 'Any' },
                        ...expiryMonths.map((value) => ({
                          value,
                          label: formatIsoMonth(value),
                        })),
                      ]}
                      value={before}
                      onValueChange={(value) =>
                        apply({ before: value || null })
                      }
                    />
                    <div>
                      <ListSortMenu
                        stacked
                        value={sort}
                        direction={direction}
                        options={[
                          { value: 'added', label: 'Added date' },
                          { value: 'title', label: 'Title' },
                          { value: 'expiry', label: 'Expiry' },
                          { value: 'statusDate', label: 'Status date' },
                        ]}
                        onValueChange={(value) =>
                          apply({ sort: value === 'added' ? null : value })
                        }
                        onDirectionChange={(value) =>
                          apply({ direction: value === 'desc' ? null : value })
                        }
                      />
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              }
            >
              {rolls.length === 0 ? (
                <EmptyList
                  icon={<IconPhoto aria-hidden />}
                  title={
                    isFiltered
                      ? 'No rolls found'
                      : status === 'inStock'
                        ? 'No film in stock'
                        : 'No rolls found'
                  }
                  description={
                    isFiltered
                      ? 'Try a different search.'
                      : status === 'inStock'
                        ? 'Add rolls to see them here.'
                        : 'No rolls have this status.'
                  }
                />
              ) : status === 'inStock' && view === 'stock' ? (
                <FilmRollStockTable
                  groups={groups}
                  hrefFor={(roll) => {
                    const next = new URLSearchParams(params.toString());
                    next.delete('view');
                    next.set('stock', roll.filmStockId);
                    next.set('format', roll.format);
                    return `${pathname}?${next.toString()}`;
                  }}
                />
              ) : (
                <FilmRollTable rolls={rolls} added={added} />
              )}
            </ListFrame>
          </div>
        )}
      </div>
    </div>
  );
}
