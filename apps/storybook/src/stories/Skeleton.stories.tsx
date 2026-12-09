import { Skeleton } from '@roll-bound/ui/components/skeleton';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/Skeleton',
  component: Skeleton,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: { className: 'h-4 w-48' },
});

export const Default = meta.story();

export const Card = meta.story({
  render: () => (
    <div className="flex items-center gap-3">
      <Skeleton className="size-10 rounded-full" />
      <div className="grid gap-2">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-4 w-32" />
      </div>
    </div>
  ),
});
