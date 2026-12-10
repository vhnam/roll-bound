import { IconChevronDown, IconStar, IconStarFilled } from '@tabler/icons-react';
import { cn } from 'cn';
import type { RefObject } from 'react';

import {
  type Ownership,
  OWNERSHIP_LABELS,
  OWNERSHIPS,
} from '@/features/gear/common';
import {
  ALL_MOUNTS,
  OWNERSHIP_FILTER_ID,
} from '@/features/gear/lenses/constants/lenses.constants';
import type { LensList } from '@/features/gear/lenses/hooks/use-lens-list';
import { Button } from '@roll-bound/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@roll-bound/ui/components/dropdown-menu';
import { Input } from '@roll-bound/ui/components/input';

type LensListControlsProps = {
  list: LensList;
  searchRef: RefObject<HTMLInputElement | null>;
  onClear: () => void;
};

/** Search, filters and the results line above the lens list. */
export function LensListControls({
  list,
  searchRef,
  onClear,
}: LensListControlsProps) {
  const { search, ownership, mount, favoritesOnly } = list;
  const mountLabel =
    mount.options.find((option) => option.value === mount.value)?.label ??
    'All';

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <form
          role="search"
          className="flex max-w-xl min-w-64 flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            search.apply();
          }}
        >
          <Input
            ref={searchRef}
            aria-label="Search lenses"
            placeholder="Name, brand, model or serial number"
            value={search.text}
            onChange={(event) => search.setText(event.target.value)}
          />
          <Button type="submit" variant="outline">
            Search
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger
              id={OWNERSHIP_FILTER_ID}
              render={<Button variant="outline" />}
            >
              Ownership:{' '}
              {/* Every label sits in one grid cell, so the button keeps the width of the longest. */}
              <span className="grid text-left">
                {OWNERSHIPS.map((value) => (
                  <span
                    key={value}
                    aria-hidden={value !== ownership.value}
                    className={cn(
                      'col-start-1 row-start-1',
                      value !== ownership.value && 'invisible'
                    )}
                  >
                    {OWNERSHIP_LABELS[value]}
                  </span>
                ))}
              </span>
              <IconChevronDown data-icon="inline-end" />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuRadioGroup
                value={ownership.value}
                onValueChange={(value) => ownership.set(value as Ownership)}
              >
                {OWNERSHIPS.map((value) => (
                  <DropdownMenuRadioItem key={value} value={value}>
                    {OWNERSHIP_LABELS[value]} ({ownership.counts[value].matches}
                    )
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          {mount.isVisible && (
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="outline" />}>
                Mount: {mountLabel}
                <IconChevronDown data-icon="inline-end" />
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuRadioGroup
                  value={mount.value}
                  onValueChange={(value) => mount.set(value as string)}
                >
                  <DropdownMenuRadioItem value={ALL_MOUNTS}>
                    All
                  </DropdownMenuRadioItem>
                  {mount.options.map((option) => (
                    <DropdownMenuRadioItem
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <Button
            variant="outline"
            aria-pressed={favoritesOnly.value}
            className="aria-pressed:border-primary/50 aria-pressed:bg-primary/10"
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
            Favorites only
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {list.resultsLine}
        </p>
        {/* Always laid out, so the list does not move when it appears. */}
        <Button
          variant="ghost"
          size="sm"
          aria-label="Clear search and filters"
          className={cn(!list.showClear && 'invisible')}
          onClick={onClear}
        >
          Clear
        </Button>
      </div>
    </div>
  );
}
