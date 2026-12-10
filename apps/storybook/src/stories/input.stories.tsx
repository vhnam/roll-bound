import { Input } from '@roll-bound/ui/components/input';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/Input',
  component: Input,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: { placeholder: 'Type here…', className: 'w-64' },
});

export const Default = meta.story();

export const Disabled = meta.story({ args: { disabled: true } });

export const Invalid = meta.story({
  args: { 'aria-invalid': true, defaultValue: 'not-an-email' },
});

export const File = meta.story({ args: { type: 'file' } });
