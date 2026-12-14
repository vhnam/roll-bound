'use client';

import { IconPhoto, IconSearch } from '@tabler/icons-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useRef, useState, type RefObject } from 'react';

import {
  FILM_ROLL_FORMATS,
  FILM_ROLL_STATUSES,
  FILM_TYPES,
} from '@roll-bound/contracts';
import { Badge } from '@roll-bound/ui/components/badge';
import { Button } from '@roll-bound/ui/components/button';
import { Input } from '@roll-bound/ui/components/input';
import { FilterCombobox } from '@roll-bound/ui/composed/filter-combobox';

import { FilmRollStockTable } from '#/features/film-rolls/components/film-roll-stock-table';
import { FilmRollTable } from '#/features/film-rolls/components/film-roll-table';
import { useRollList } from '#/features/film-rolls/hooks/use-film-rolls';
import {
  expiryStatus,
  groupRolls,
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
        placeholder="Stock, manufacturer or short ID"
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
  const search = params.get('search') ?? '';
  const statusParam = params.get('status');
  const status =
    statusParam === 'all' ||
    FILM_ROLL_STATUSES.some((value) => value === statusParam)
      ? statusParam!
      : 'inStock';
  const stockId = params.get('stock') || 'all';
  const view = params.get('view') === 'roll' ? 'roll' : 'stock';
  const expiryParam = params.get('expiry');
  const expiry = ['expired', 'expiresSoon', 'notExpired', 'unknown'].some(
    (value) => value === expiryParam
  )
    ? expiryParam!
    : 'all';
  const before = params.get('before') || '';
  const formatParam = params.get('format');
  const format = FILM_ROLL_FORMATS.some((value) => value === formatParam)
    ? formatParam!
    : 'all';
  const typeParam = params.get('type');
  const type = FILM_TYPES.some((value) => value === typeParam)
    ? typeParam!
    : 'all';
  const typeLabels: Record<(typeof FILM_TYPES)[number], string> = {
    colorNegative: 'Color negative',
    blackAndWhiteNegative: 'Black-and-white negative',
    colorReversal: 'Color reversal',
    blackAndWhiteReversal: 'Black-and-white reversal',
    other: 'Other',
  };
  const sortParam = params.get('sort');
  const sort =
    sortParam === 'expiry' || sortParam === 'title' ? sortParam : 'added';
  const direction = params.get('direction') === 'asc' ? 'asc' : 'desc';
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
  const stocks = Array.from(
    new Map(
      allRolls.map((roll) => [
        roll.filmStockId,
        `${roll.stock.brand} ${roll.stock.name}`,
      ])
    ).entries()
  ).sort((first, second) => first[1].localeCompare(second[1]));
  const formats = Array.from(
    new Set(allRolls.map((roll) => roll.format))
  ).sort();
  const rolls = allRolls
    .filter(
      (roll) =>
        (status === 'all' || roll.status === status) &&
        (stockId === 'all' || roll.filmStockId === stockId) &&
        (format === 'all' || roll.format === format) &&
        (type === 'all' || roll.stock.filmType === type) &&
        (expiry === 'all' || expiryStatus(roll) === expiry) &&
        (!before ||
          (!!roll.expiryYear &&
            (roll.expiryYear < Number(before.slice(0, 4)) ||
              (roll.expiryYear === Number(before.slice(0, 4)) &&
                !!roll.expiryMonth &&
                `${roll.expiryYear}-${String(roll.expiryMonth).padStart(2, '0')}` <
                  before)))) &&
        `${roll.shortId} ${roll.stock.brand} ${roll.stock.name} ${roll.stock.manufacturer ?? ''}`
          .toLowerCase()
          .includes(search.trim().toLowerCase())
    )
    .sort((first, second) => {
      const firstValue =
        sort === 'added'
          ? first.createdAt
          : sort === 'title'
            ? `${first.stock.brand} ${first.stock.name} ${first.format}`
            : first.expiryYear
              ? `${String(first.expiryYear).padStart(4, '0')}-${String(first.expiryMonth ?? 0).padStart(2, '0')}`
              : '';
      const secondValue =
        sort === 'added'
          ? second.createdAt
          : sort === 'title'
            ? `${second.stock.brand} ${second.stock.name} ${second.format}`
            : second.expiryYear
              ? `${String(second.expiryYear).padStart(4, '0')}-${String(second.expiryMonth ?? 0).padStart(2, '0')}`
              : '';
      if (sort === 'expiry' && (!firstValue || !secondValue))
        return firstValue ? -1 : secondValue ? 1 : 0;
      return (
        firstValue.localeCompare(secondValue) * (direction === 'asc' ? 1 : -1)
      );
    });
  const groups = groupRolls(
    allRolls.filter((roll) => roll.status === 'inStock'),
    rolls
  );
  const clear = () => {
    apply({
      search: null,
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
            <div className="flex items-center gap-3">
              <p aria-live="polite" className="text-sm text-muted-foreground">
                {search
                  ? `${rolls.length} of ${data?.length ?? 0} film rolls match “${search}”`
                  : `${rolls.length} ${rolls.length === 1 ? 'film roll' : 'film rolls'}`}
              </p>
              <Button
                variant="ghost"
                size="sm"
                aria-label="Clear filters"
                className={
                  !search &&
                  type === 'all' &&
                  stockId === 'all' &&
                  format === 'all' &&
                  expiry === 'all' &&
                  !before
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
                            status: tab.value === 'inStock' ? null : tab.value,
                          })
                        }
                      >
                        {tab.label}{' '}
                        <Badge
                          variant={
                            status === tab.value ? 'default' : 'secondary'
                          }
                        >
                          {tab.value === 'all'
                            ? allRolls.length
                            : allRolls.filter(
                                (roll) => roll.status === tab.value
                              ).length}
                        </Badge>
                      </Button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <FilterCombobox
                      triggerLabel={
                        stockId === 'all'
                          ? 'Stock: All'
                          : `Stock: ${stocks.find(([id]) => id === stockId)?.[1] ?? 'All'}`
                      }
                      title="Filter by film stock"
                      searchLabel="Search film stocks"
                      options={[
                        { value: 'all', label: 'Stock: All' },
                        ...stocks.map(([value, label]) => ({
                          value,
                          label: `Stock: ${label}`,
                        })),
                      ]}
                      value={stockId}
                      onValueChange={(value) =>
                        apply({ stock: value === 'all' ? null : value })
                      }
                    />
                    <FilterCombobox
                      triggerLabel={
                        format === 'all' ? 'Format: All' : `Format: ${format}`
                      }
                      title="Filter by format"
                      searchLabel="Search formats"
                      options={[
                        { value: 'all', label: 'Format: All' },
                        ...formats.map((value) => ({
                          value,
                          label: `Format: ${value}`,
                        })),
                      ]}
                      value={format}
                      onValueChange={(value) =>
                        apply({ format: value === 'all' ? null : value })
                      }
                    />
                    <FilterCombobox
                      triggerLabel={
                        expiry === 'all'
                          ? 'Expiry: All'
                          : `Expiry: ${({ expired: 'Expired', expiresSoon: 'Expires soon', notExpired: 'Not expired', unknown: 'Unknown' } as Record<string, string>)[expiry] ?? 'All'}`
                      }
                      title="Filter by expiry status"
                      searchLabel="Search expiry status"
                      options={[
                        { value: 'all', label: 'Expiry: All' },
                        { value: 'expired', label: 'Expiry: Expired' },
                        { value: 'expiresSoon', label: 'Expiry: Expires soon' },
                        { value: 'notExpired', label: 'Expiry: Not expired' },
                        { value: 'unknown', label: 'Expiry: Unknown' },
                      ]}
                      value={expiry}
                      onValueChange={(value) =>
                        apply({ expiry: value === 'all' ? null : value })
                      }
                    />
                    <label className="flex items-center gap-2 px-2 text-sm">
                      Expiry before{' '}
                      <Input
                        type="month"
                        aria-label="Expiry before"
                        value={before}
                        onChange={(event) =>
                          apply({ before: event.target.value || null })
                        }
                        className="w-auto"
                      />
                    </label>
                    <FilterCombobox
                      triggerLabel={
                        type === 'all'
                          ? 'Type: All'
                          : `Type: ${typeLabels[type as (typeof FILM_TYPES)[number]]}`
                      }
                      title="Filter by film type"
                      searchLabel="Search film types"
                      options={[
                        { value: 'all', label: 'Type: All' },
                        ...FILM_TYPES.map((value) => ({
                          value,
                          label: `Type: ${typeLabels[value]}`,
                        })),
                      ]}
                      value={type}
                      onValueChange={(value) =>
                        apply({ type: value === 'all' ? null : value })
                      }
                    />
                    <ListSortMenu
                      value={sort}
                      direction={direction}
                      options={[
                        { value: 'added', label: 'Added date' },
                        { value: 'title', label: 'Title' },
                        { value: 'expiry', label: 'Expiry' },
                      ]}
                      onValueChange={(value) =>
                        apply({ sort: value === 'added' ? null : value })
                      }
                      onDirectionChange={(value) =>
                        apply({ direction: value === 'desc' ? null : value })
                      }
                    />
                  </div>
                </>
              }
            >
              {status === 'inStock' && (
                <div
                  role="group"
                  aria-label="Available view"
                  className="flex gap-1 border-b p-2"
                >
                  {(['stock', 'roll'] as const).map((value) => (
                    <Button
                      key={value}
                      variant="ghost"
                      aria-pressed={view === value}
                      className="aria-pressed:bg-muted aria-pressed:font-semibold"
                      onClick={() =>
                        apply({ view: value === 'stock' ? null : value })
                      }
                    >
                      By {value}
                    </Button>
                  ))}
                </div>
              )}
              {rolls.length === 0 ? (
                <EmptyList
                  icon={<IconPhoto aria-hidden />}
                  title={
                    search ||
                    stockId !== 'all' ||
                    format !== 'all' ||
                    type !== 'all' ||
                    expiry !== 'all' ||
                    before
                      ? 'No rolls found'
                      : status === 'inStock'
                        ? 'No film in stock'
                        : 'No rolls found'
                  }
                  description={
                    search ||
                    stockId !== 'all' ||
                    format !== 'all' ||
                    type !== 'all' ||
                    expiry !== 'all' ||
                    before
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
                    next.set('view', 'roll');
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
