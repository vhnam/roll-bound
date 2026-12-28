'use client';

import {
  IconChevronDown,
  IconFilter,
  IconPhoto,
  IconSearch,
} from '@tabler/icons-react';
import { useFormatter, useTranslations } from 'next-intl';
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
import { ROLL_STATUS_VARIANTS } from '#/shared/constants/roll-status-variants';
import { useLabels } from '#/shared/hooks/use-labels';
import { useRollStatusLabels } from '#/shared/hooks/use-roll-status-labels';

function FilmRollSearch({
  applied,
  inputRef,
  onApply,
}: {
  applied: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onApply: (value: string) => void;
}) {
  const translate = useTranslations('filmRolls.list');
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
        aria-label={translate('searchLabel')}
        placeholder={translate('searchPlaceholder')}
        value={searchText}
        onChange={(event) => setSearchText(event.target.value)}
      />
      <Button type="submit" variant="outline" className="px-4">
        <IconSearch aria-hidden data-icon="inline-start" />
        {translate('search')}
      </Button>
    </form>
  );
}

export function FilmRollList() {
  const translate = useTranslations('filmRolls.list');
  const labels = useLabels();
  const statusLabels = useRollStatusLabels();
  const formatter = useFormatter();
  const formatIsoMonth = (isoMonth: string) => {
    const [year, month] = isoMonth.split('-').map(Number);
    return formatter.dateTime(new Date(year!, month! - 1, 1), {
      month: 'short',
      year: 'numeric',
    });
  };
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
    { value: 'inStock', label: translate('available') },
    { value: 'loaded', label: statusLabels.loaded },
    { value: 'exposed', label: statusLabels.exposed },
    { value: 'sentToLab', label: statusLabels.sentToLab },
    { value: 'developed', label: statusLabels.developed },
    { value: 'discarded', label: statusLabels.discarded },
    { value: 'all', label: translate('all') },
  ] as const;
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
      <ListHeader title={translate('title')}>
        <AddLinkButton href="/film/rolls/new" label={translate('add')} />
      </ListHeader>
      <div className="flex flex-col gap-4 p-6">
        {isPending && <ListSkeleton label={translate('loading')} />}
        {isError && (
          <ListLoadError
            message={translate('loadFailed')}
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
                  ? translate('matches', {
                      shown: rolls.length,
                      total: data?.length ?? 0,
                      search,
                    })
                  : translate('count', { count: rolls.length })}
              </p>
              <Button
                variant="ghost"
                size="sm"
                aria-label={translate('clearFilters')}
                className={isFiltered ? undefined : 'invisible'}
                onClick={clear}
              >
                {translate('clear')}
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
                      aria-label={translate('status')}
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
                              tab.value === 'all'
                                ? status === tab.value
                                  ? 'default'
                                  : 'secondary'
                                : ROLL_STATUS_VARIANTS[tab.value]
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
                      {translate('filters')}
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
                        label={translate('view')}
                        triggerLabel={
                          view === 'stock'
                            ? translate('byStock')
                            : translate('byRoll')
                        }
                        title={translate('viewTitle')}
                        searchLabel={translate('viewSearch')}
                        options={[
                          { value: 'roll', label: translate('byRoll') },
                          { value: 'stock', label: translate('byStock') },
                        ]}
                        value={view}
                        onValueChange={(value) =>
                          apply({ view: value === 'roll' ? null : value })
                        }
                      />
                    )}
                    <FilterCombobox
                      className="w-full justify-start"
                      label={translate('digitized')}
                      triggerLabel={
                        digitized === 'yes'
                          ? translate('yes')
                          : digitized === 'no'
                            ? translate('no')
                            : translate('all')
                      }
                      title={translate('digitizedTitle')}
                      searchLabel={translate('digitizedSearch')}
                      options={[
                        { value: 'all', label: translate('all') },
                        { value: 'yes', label: translate('yes') },
                        { value: 'no', label: translate('no') },
                      ]}
                      value={digitized}
                      onValueChange={(value) =>
                        apply({ digitized: value === 'all' ? null : value })
                      }
                    />
                    <FilterCombobox
                      className="w-full justify-start"
                      label={translate('stock')}
                      triggerLabel={
                        stockId === 'all'
                          ? translate('all')
                          : (stocks.find(([id]) => id === stockId)?.[1] ??
                            translate('all'))
                      }
                      title={translate('stockTitle')}
                      searchLabel={translate('stockSearch')}
                      options={[
                        { value: 'all', label: translate('all') },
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
                      label={translate('format')}
                      triggerLabel={
                        format === 'all'
                          ? translate('all')
                          : labels.rollFormat(format)
                      }
                      title={translate('formatTitle')}
                      searchLabel={translate('formatSearch')}
                      options={[
                        { value: 'all', label: translate('all') },
                        ...formats.map((value) => ({
                          value,
                          label: labels.rollFormat(value),
                        })),
                      ]}
                      value={format}
                      onValueChange={(value) =>
                        apply({ format: value === 'all' ? null : value })
                      }
                    />
                    <FilterCombobox
                      className="w-full justify-start"
                      label={translate('type')}
                      triggerLabel={
                        type === 'all'
                          ? translate('all')
                          : labels.filmType(type as (typeof FILM_TYPES)[number])
                      }
                      title={translate('typeTitle')}
                      searchLabel={translate('typeSearch')}
                      options={[
                        { value: 'all', label: translate('all') },
                        ...FILM_TYPES.map((value) => ({
                          value,
                          label: labels.filmType(value),
                        })),
                      ]}
                      value={type}
                      onValueChange={(value) =>
                        apply({ type: value === 'all' ? null : value })
                      }
                    />
                    <FilterCombobox
                      className="w-full justify-start"
                      label={translate('expiry')}
                      triggerLabel={
                        expiry === 'all'
                          ? translate('all')
                          : translate(
                              `expiryStatus.${expiry}` as 'expiryStatus.expired'
                            )
                      }
                      title={translate('expiryTitle')}
                      searchLabel={translate('expirySearch')}
                      options={[
                        { value: 'all', label: translate('all') },
                        {
                          value: 'expired',
                          label: translate('expiryStatus.expired'),
                        },
                        {
                          value: 'expiresSoon',
                          label: translate('expiryStatus.expiresSoon'),
                        },
                        {
                          value: 'notExpired',
                          label: translate('expiryStatus.notExpired'),
                        },
                        {
                          value: 'unknown',
                          label: translate('expiryStatus.unknown'),
                        },
                      ]}
                      value={expiry}
                      onValueChange={(value) =>
                        apply({ expiry: value === 'all' ? null : value })
                      }
                    />
                    <FilterCombobox
                      className="w-full justify-start"
                      label={translate('expiryBefore')}
                      triggerLabel={
                        before ? formatIsoMonth(before) : translate('any')
                      }
                      title={translate('expiryBeforeTitle')}
                      searchLabel={translate('expiryBeforeSearch')}
                      options={[
                        { value: '', label: translate('any') },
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
                          { value: 'added', label: translate('sortAdded') },
                          { value: 'title', label: translate('sortTitle') },
                          { value: 'expiry', label: translate('expiry') },
                          {
                            value: 'statusDate',
                            label: translate('sortStatusDate'),
                          },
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
                      ? translate('noneFound')
                      : status === 'inStock'
                        ? translate('noStock')
                        : translate('noneFound')
                  }
                  description={
                    isFiltered
                      ? translate('tryDifferent')
                      : status === 'inStock'
                        ? translate('addToSee')
                        : translate('noneWithStatus')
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
