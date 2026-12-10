import { Button } from '@roll-bound/ui/components/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@roll-bound/ui/components/tooltip';

import preview from '../../.storybook/preview';

type Side = 'top' | 'right' | 'bottom' | 'left';

function Demo({ side }: { side?: Side }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline" />}>
        {side ?? 'Hover me'}
      </TooltipTrigger>
      <TooltipContent side={side}>Add to library</TooltipContent>
    </Tooltip>
  );
}

const meta = preview.meta({
  title: 'UI/Tooltip',
  component: Tooltip,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <TooltipProvider>
        <Story />
      </TooltipProvider>
    ),
  ],
});

export const Default = meta.story({ render: () => <Demo /> });

export const Sides = meta.story({
  render: () => (
    <div className="flex gap-2">
      {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
        <Demo key={side} side={side} />
      ))}
    </div>
  ),
});
