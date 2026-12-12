import { Field, FieldLabel } from '@roll-bound/ui/components/field';
import { Textarea } from '@roll-bound/ui/components/textarea';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/Textarea',
  component: Textarea,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: { placeholder: 'Type here…', className: 'w-72' },
});

export const Default = meta.story();

export const WithLabel = meta.story({
  render: (args) => (
    <Field className="w-72">
      <FieldLabel htmlFor="notes">Notes</FieldLabel>
      <Textarea id="notes" {...args} />
    </Field>
  ),
});

export const Disabled = meta.story({
  args: { disabled: true, defaultValue: 'Scratched front element.' },
});

export const Invalid = meta.story({
  args: { 'aria-invalid': true, defaultValue: 'Too long for the field…' },
});
