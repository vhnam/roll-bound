import { Button } from '@roll-bound/ui/components/button';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@roll-bound/ui/components/popover';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/Popover',
  component: Popover,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
});

export const Default = meta.story({
  render: () => (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>
        Stop spacing
      </PopoverTrigger>
      <PopoverContent className="w-72">
        <PopoverHeader>
          <PopoverTitle>Stop spacing</PopoverTitle>
          <PopoverDescription>
            The click stops on the aperture ring: full, half or third stops.
          </PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  ),
});
