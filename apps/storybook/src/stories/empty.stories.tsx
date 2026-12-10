import { IconAperture, IconPlus } from '@tabler/icons-react';

import { Button } from '@roll-bound/ui/components/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@roll-bound/ui/components/empty';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/Empty',
  component: Empty,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
});

export const Default = meta.story({
  render: () => (
    <Empty className="w-md border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <IconAperture aria-hidden />
        </EmptyMedia>
        <EmptyTitle>No lenses yet</EmptyTitle>
        <EmptyDescription>
          Add the lenses you shoot with to track them alongside your cameras.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button>
          <IconPlus data-icon="inline-start" />
          Add lens
        </Button>
      </EmptyContent>
    </Empty>
  ),
});

/** No icon: a search or filter with no results. */
export const NoMatches = meta.story({
  render: () => (
    <Empty className="w-md border">
      <EmptyHeader>
        <EmptyTitle>No matches</EmptyTitle>
        <EmptyDescription>2 matches in Previously owned.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" size="sm">
          Clear search and filters
        </Button>
      </EmptyContent>
    </Empty>
  ),
});
