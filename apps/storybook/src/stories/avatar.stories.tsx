import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from '@roll-bound/ui/components/avatar';

import preview from '../../.storybook/preview';

// Inline, so the story needs no network.
const photo = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#ea580c"/><circle cx="20" cy="16" r="7" fill="#fff7ed"/><rect x="8" y="26" width="24" height="14" rx="7" fill="#fff7ed"/></svg>'
)}`;

const sizes = ['sm', 'default', 'lg'] as const;

const meta = preview.meta({
  title: 'UI/Avatar',
  component: Avatar,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  argTypes: { size: { control: 'select', options: sizes } },
  render: (args) => (
    <Avatar {...args}>
      <AvatarImage src={photo} alt="Ada Lovelace" />
      <AvatarFallback>AL</AvatarFallback>
    </Avatar>
  ),
});

export const Default = meta.story();

export const Fallback = meta.story({
  render: (args) => (
    <Avatar {...args}>
      <AvatarFallback>AL</AvatarFallback>
    </Avatar>
  ),
});

export const Sizes = meta.story({
  render: () => (
    <div className="flex items-center gap-2">
      {sizes.map((size) => (
        <Avatar key={size} size={size}>
          <AvatarFallback>AL</AvatarFallback>
        </Avatar>
      ))}
    </div>
  ),
});

export const WithBadge = meta.story({
  render: (args) => (
    <Avatar {...args}>
      <AvatarImage src={photo} alt="Ada Lovelace" />
      <AvatarFallback>AL</AvatarFallback>
      <AvatarBadge />
    </Avatar>
  ),
});

export const Group = meta.story({
  render: () => (
    <AvatarGroup>
      {['AL', 'GH', 'KJ'].map((initials) => (
        <Avatar key={initials}>
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
      ))}
      <AvatarGroupCount>+4</AvatarGroupCount>
    </AvatarGroup>
  ),
});
