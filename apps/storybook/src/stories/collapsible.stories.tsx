import { IconChevronDown } from '@tabler/icons-react';

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@roll-bound/ui/components/collapsible';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/Collapsible',
  component: Collapsible,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: { defaultOpen: false },
  render: (args) => (
    <Collapsible {...args} className="w-96 border">
      <CollapsibleTrigger className="group flex w-full items-center justify-between gap-4 bg-muted px-4 py-3 text-left text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring data-panel-open:border-b">
        <span className="flex items-center gap-2">
          <IconChevronDown
            aria-hidden
            className="size-4 -rotate-90 transition-transform group-data-panel-open:rotate-0"
          />
          Aperture markings (optional)
        </span>
        <span className="font-mono text-xs text-muted-foreground">
          f/1.8 to f/16
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent className="p-4 text-xs">
        f/1.8, f/2, f/2.8, f/4, f/5.6, f/8, f/11, f/16
      </CollapsibleContent>
    </Collapsible>
  ),
});

export const Closed = meta.story({});

export const Open = meta.story({ args: { defaultOpen: true } });
