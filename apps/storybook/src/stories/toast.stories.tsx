import { Button } from '@roll-bound/ui/components/button';
import { Toaster, toast } from '@roll-bound/ui/components/toast';

import preview from '../../.storybook/preview';

const types = ['success', 'info', 'warning', 'error', 'loading'] as const;

const meta = preview.meta({
  title: 'UI/Toast',
  component: Toaster,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <Toaster>
        <Story />
      </Toaster>
    ),
  ],
});

export const Default = meta.story({
  render: () => (
    <Button
      variant="outline"
      onClick={() =>
        toast.add({
          title: 'Roll saved',
          description: 'Portra 400 · Roll 12',
        })
      }
    >
      Show toast
    </Button>
  ),
});

export const Types = meta.story({
  render: () => (
    <div className="flex flex-wrap gap-2">
      {types.map((type) => (
        <Button
          key={type}
          variant="outline"
          onClick={() =>
            toast.add({
              type,
              title: type,
              description: 'Portra 400 · Roll 12',
            })
          }
        >
          {type}
        </Button>
      ))}
    </div>
  ),
});

export const WithAction = meta.story({
  render: () => (
    <Button
      variant="outline"
      onClick={() =>
        toast.add({
          title: 'Roll archived',
          actionProps: { children: 'Undo', onClick: () => {} },
        })
      }
    >
      Archive roll
    </Button>
  ),
});
