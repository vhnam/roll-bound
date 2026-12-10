import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from '@roll-bound/ui/components/field';
import { Input } from '@roll-bound/ui/components/input';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/Field',
  component: Field,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  argTypes: {
    orientation: {
      control: 'select',
      options: ['vertical', 'horizontal', 'responsive'],
    },
  },
  render: (args) => (
    <Field {...args} className="w-80">
      <FieldLabel htmlFor="email">Email</FieldLabel>
      <Input id="email" type="email" placeholder="you@example.com" />
      <FieldDescription>We never share your email.</FieldDescription>
    </Field>
  ),
});

export const Default = meta.story();

export const Horizontal = meta.story({ args: { orientation: 'horizontal' } });

export const WithError = meta.story({
  render: (args) => (
    <Field {...args} className="w-80">
      <FieldLabel htmlFor="username">Username</FieldLabel>
      <Input id="username" defaultValue="ab" aria-invalid />
      <FieldError errors={[{ message: 'Use at least 3 characters.' }]} />
    </Field>
  ),
});

export const Form = meta.story({
  render: () => (
    <FieldSet className="w-96">
      <FieldLegend>Profile</FieldLegend>
      <FieldDescription>Shown on your public page.</FieldDescription>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">Name</FieldLabel>
          <Input id="name" placeholder="Ada Lovelace" />
        </Field>
        <FieldSeparator />
        <Field>
          <FieldLabel htmlFor="website">Website</FieldLabel>
          <Input id="website" type="url" placeholder="https://" />
          <FieldDescription>Optional.</FieldDescription>
        </Field>
      </FieldGroup>
    </FieldSet>
  ),
});
