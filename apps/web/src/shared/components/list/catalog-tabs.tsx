import { Badge } from '@roll-bound/ui/components/badge';
import { Button } from '@roll-bound/ui/components/button';

export type CatalogTab = {
  value: string;
  label: string;
  selected: boolean;
  count: number;
};

/** The Source or Status tab group of a catalog list, each tab with its count. */
export function CatalogTabs({
  label,
  tabs,
  tabId,
  onSelect,
}: {
  label: string;
  tabs: CatalogTab[];
  /** The element id of a tab, where focus can move after a restore. */
  tabId: (tab: string) => string;
  onSelect: (tab: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1">
      {tabs.map(({ value, label: tabLabel, selected, count }) => (
        <Button
          key={value}
          id={tabId(value)}
          variant="ghost"
          aria-pressed={selected}
          className="text-foreground/70 aria-pressed:bg-background aria-pressed:font-semibold aria-pressed:text-foreground"
          onClick={() => onSelect(value)}
        >
          {tabLabel}{' '}
          <Badge variant={selected ? 'default' : 'secondary'}>{count}</Badge>
        </Button>
      ))}
    </div>
  );
}
