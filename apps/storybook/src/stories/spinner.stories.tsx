import { Button } from '@roll-bound/ui/components/button';
import { Spinner } from '@roll-bound/ui/components/spinner';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/Spinner',
  component: Spinner,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
});

export const Default = meta.story({});

export const Sizes = meta.story({
  render: () => (
    <div className="flex items-center gap-4">
      <Spinner className="size-3" />
      <Spinner />
      <Spinner className="size-6" />
    </div>
  ),
});

/** In a button the label says what happens, so the spinner is hidden from screen readers. */
export const InButton = meta.story({
  render: () => (
    <Button disabled>
      <Spinner aria-hidden data-icon="inline-start" />
      Saving…
    </Button>
  ),
});
