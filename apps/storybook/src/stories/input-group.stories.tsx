import { IconSearch } from '@tabler/icons-react';

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from '@roll-bound/ui/components/input-group';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/InputGroup',
  component: InputGroup,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
});

export const WithIcon = meta.story({
  render: () => (
    <InputGroup className="w-72">
      <InputGroupAddon>
        <IconSearch aria-hidden />
      </InputGroupAddon>
      <InputGroupInput aria-label="Search" placeholder="Search…" />
    </InputGroup>
  ),
});

export const WithText = meta.story({
  render: () => (
    <InputGroup className="w-72">
      <InputGroupAddon>
        <InputGroupText>f/</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        aria-label="Maximum aperture"
        placeholder="1.8"
        className="font-mono"
      />
    </InputGroup>
  ),
});

export const WithButton = meta.story({
  render: () => (
    <InputGroup className="w-72">
      <InputGroupInput aria-label="Search" placeholder="Name or description" />
      <InputGroupAddon align="inline-end">
        <InputGroupButton variant="outline">Search</InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  ),
});

export const Disabled = meta.story({
  render: () => (
    <InputGroup className="w-72" data-disabled>
      <InputGroupInput aria-label="Search" placeholder="Search…" disabled />
    </InputGroup>
  ),
});

export const Invalid = meta.story({
  render: () => (
    <InputGroup className="w-72">
      <InputGroupInput aria-label="Search" aria-invalid defaultValue="??" />
    </InputGroup>
  ),
});
