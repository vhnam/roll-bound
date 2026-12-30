import { useTranslations } from 'next-intl';

import { Badge } from '@roll-bound/ui/components/badge';
import { Button } from '@roll-bound/ui/components/button';

export type CatalogTab = {
  value: string;
  label: string;
  selected: boolean;
  count: number;
};

/** A status tab keeps its status color; the other tabs show which one is picked. */
const STATUS_TAB_VARIANTS: Record<string, 'success' | 'secondary'> = {
  active: 'success',
  archived: 'secondary',
};

/** The Source or Status tab group of a catalog list, each tab with its count. */
export function CatalogTabs({
  label,
  tabs,
  tabId,
  onSelect,
}: {
  /** The rules' tab group name, "Source" or "Status": the key of its translation. */
  label: string;
  tabs: CatalogTab[];
  /** The element id of a tab, where focus can move after a restore. */
  tabId: (tab: string) => string;
  onSelect: (tab: string) => void;
}) {
  const translate = useTranslations('catalog.tabs');
  return (
    <div
      role="group"
      aria-label={translate(label.toLowerCase() as 'source')}
      className="flex gap-1"
    >
      {tabs.map(({ value, selected, count }) => (
        <Button
          key={value}
          id={tabId(value)}
          variant="ghost"
          aria-pressed={selected}
          className="text-foreground/70 aria-pressed:bg-background aria-pressed:font-semibold aria-pressed:text-foreground"
          onClick={() => onSelect(value)}
        >
          {translate(value as 'all')}{' '}
          <Badge
            variant={
              STATUS_TAB_VARIANTS[value] ?? (selected ? 'default' : 'secondary')
            }
          >
            {count}
          </Badge>
        </Button>
      ))}
    </div>
  );
}
