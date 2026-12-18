import { IconSearch, IconStar, IconStarFilled } from '@tabler/icons-react';
import { cn } from 'cn';
import { useTranslations } from 'next-intl';
import type { ReactNode, RefObject } from 'react';

import { Badge } from '@roll-bound/ui/components/badge';
import { Button } from '@roll-bound/ui/components/button';
import { Input } from '@roll-bound/ui/components/input';
import { FilterCombobox } from '@roll-bound/ui/composed/filter-combobox';

import { GearSortMenu } from '#/features/gear/common/components/gear-sort-menu';
import {
  type GearNoun,
  OWNERSHIPS,
} from '#/features/gear/common/constants/gear.constants';
import { useGearLabels } from '#/features/gear/common/hooks/use-gear-labels';
import type { GearList } from '#/features/gear/common/hooks/use-gear-list';
import { type GearItem } from '#/features/gear/common/lib/gear-inventory';
import { ALL_VALUES } from '#/features/gear/common/lib/list-view';

import { ListFrame } from '#/shared/components/list/list-frame';

const OWNERSHIP_FILTERS = [ALL_VALUES, ...OWNERSHIPS] as const;

type GearListControlsProps<Item extends GearItem> = {
  list: GearList<Item>;
  noun: GearNoun['one'];
  searchRef: RefObject<HTMLInputElement | null>;
  onClear: () => void;
  /** The table or an empty state, framed under the filters. */
  children: ReactNode;
};

/** The search and results line, then the framed list under its filters. */
export function GearListControls<Item extends GearItem>({
  list,
  noun,
  searchRef,
  onClear,
  children,
}: GearListControlsProps<Item>) {
  const translate = useTranslations('gear.controls');
  const labels = useGearLabels();
  const filterLabels = { ...labels.ownership, all: translate('all') };
  const { search, ownership, filters, favoritesOnly } = list;
  return (
    // Fades in, so the list does not pop in after a load.
    <div className="flex animate-in flex-col gap-3 duration-200 fade-in-0 motion-reduce:animate-none">
      <form
        role="search"
        className="flex"
        onSubmit={(event) => {
          event.preventDefault();
          search.apply();
        }}
      >
        <Input
          ref={searchRef}
          aria-label={translate('searchLabel', { type: noun })}
          placeholder={translate('searchPlaceholder')}
          value={search.text}
          onChange={(event) => search.setText(event.target.value)}
        />
        <Button type="submit" variant="outline" className="px-4">
          <IconSearch aria-hidden data-icon="inline-start" />
          {translate('search')}
        </Button>
      </form>

      <div className="flex items-center gap-3">
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {list.resultsLine}
        </p>
        {/* Always laid out, so the list does not move when it appears. */}
        <Button
          variant="ghost"
          size="sm"
          aria-label={translate('clearAll')}
          className={cn(!list.showClear && 'invisible')}
          onClick={onClear}
        >
          {translate('clear')}
        </Button>
      </div>

      <ListFrame
        toolbar={
          <>
            <div
              role="group"
              aria-label={translate('ownership')}
              className="flex gap-1"
            >
              {OWNERSHIP_FILTERS.map((value) => (
                <Button
                  key={value}
                  // The chosen tab takes focus when a row or an empty state changes the filter.
                  id={
                    value === ownership.value ? ownership.filterId : undefined
                  }
                  variant="ghost"
                  aria-pressed={value === ownership.value}
                  className="text-foreground/70 aria-pressed:bg-background aria-pressed:font-semibold aria-pressed:text-foreground"
                  onClick={() => ownership.set(value)}
                >
                  {filterLabels[value]}{' '}
                  <Badge
                    variant={
                      value === ownership.value ? 'default' : 'secondary'
                    }
                  >
                    {ownership.counts[value].matches}
                  </Badge>
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {filters.map(
                (filter) =>
                  filter.isVisible && (
                    <FilterCombobox
                      key={filter.label}
                      triggerLabel={translate('filterTrigger', {
                        label: filter.label,
                        value:
                          filter.options.find(
                            (option) => option.value === filter.value
                          )?.label ?? translate('all'),
                      })}
                      title={translate('filterTitle', {
                        label: filter.label.toLocaleLowerCase(),
                      })}
                      searchLabel={translate('filterSearch', {
                        label: filter.label.toLocaleLowerCase(),
                      })}
                      options={[
                        { value: ALL_VALUES, label: translate('all') },
                        ...filter.options,
                      ]}
                      value={filter.value}
                      onValueChange={filter.set}
                    />
                  )
              )}

              <Button
                variant="ghost"
                aria-pressed={favoritesOnly.value}
                className="aria-pressed:bg-background"
                onClick={favoritesOnly.toggle}
              >
                {favoritesOnly.value ? (
                  <IconStarFilled
                    data-icon="inline-start"
                    className="text-primary"
                  />
                ) : (
                  <IconStar data-icon="inline-start" />
                )}
                {translate('favoritesOnly')}
              </Button>

              <GearSortMenu list={list} />
            </div>
          </>
        }
      >
        {children}
      </ListFrame>
    </div>
  );
}
