import { IconChevronDown } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import { type PropsWithChildren, useState } from 'react';

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@roll-bound/ui/components/collapsible';

type FormSectionProps = PropsWithChildren<{
  title: string;
  /** What the section holds, shown while it's closed or open; null shows "Not set". */
  summary: string | null;
  /** Kept open while a field inside has an error, so the error is in view. */
  hasError: boolean;
  /** Set while the section can't be opened yet: what the photographer must do first. */
  lockedHint?: string | null;
  /** A click on the locked header: lead the photographer to what's missing. */
  onLockedClick?: () => void;
}>;

/** An optional part of the form, closed until the photographer opens it. */
export function FormSection({
  title,
  summary,
  hasError,
  lockedHint = null,
  onLockedClick,
  children,
}: FormSectionProps) {
  const translate = useTranslations('common');
  const [isOpen, setIsOpen] = useState(false);
  const isLocked = lockedHint !== null;

  return (
    <Collapsible
      className="border"
      open={!isLocked && (isOpen || hasError)}
      onOpenChange={(open) => {
        if (isLocked) {
          onLockedClick?.();
          return;
        }
        setIsOpen(open);
      }}
    >
      {/* aria-disabled, not disabled: the header stays focusable, so the hint is read out. */}
      <CollapsibleTrigger
        aria-disabled={isLocked || undefined}
        className="group/trigger flex w-full cursor-pointer items-center justify-between gap-4 border-l-2 border-l-primary bg-primary/10 px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring aria-disabled:cursor-default aria-disabled:border-l-transparent aria-disabled:bg-transparent data-panel-open:border-b"
      >
        <span className="flex items-center gap-2 font-heading text-sm font-medium group-aria-disabled/trigger:text-muted-foreground">
          <IconChevronDown
            aria-hidden
            className="size-4 -rotate-90 text-muted-foreground transition-transform group-data-panel-open/trigger:rotate-0 motion-reduce:transition-none"
          />
          {title}
        </span>
        <span className="truncate font-mono text-xs text-foreground/70 group-aria-disabled/trigger:text-muted-foreground">
          {lockedHint ?? summary ?? translate('notSet')}
        </span>
      </CollapsibleTrigger>
      {/* Kept mounted: closing the section keeps its fields' values and their state. */}
      <CollapsibleContent keepMounted className="data-closed:hidden">
        <div className="flex flex-col gap-5 p-4">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}
