import { IconAlertTriangle, IconInfoCircle } from '@tabler/icons-react';

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from '@roll-bound/ui/components/alert';
import { Button } from '@roll-bound/ui/components/button';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/Alert',
  component: Alert,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'destructive', 'success', 'warning', 'info'],
    },
  },
  render: (args) => (
    <Alert {...args} className="max-w-md">
      <IconInfoCircle />
      <AlertTitle>Heads up</AlertTitle>
      <AlertDescription>
        Your session will expire in 5 minutes.
      </AlertDescription>
    </Alert>
  ),
});

export const Default = meta.story();

export const Destructive = meta.story({
  args: { variant: 'destructive' },
  render: (args) => (
    <Alert {...args} className="max-w-md">
      <IconAlertTriangle />
      <AlertTitle>Payment failed</AlertTitle>
      <AlertDescription>
        Check your card details and try again.
      </AlertDescription>
    </Alert>
  ),
});

export const WithAction = meta.story({
  render: (args) => (
    <Alert {...args} className="max-w-md">
      <IconInfoCircle />
      <AlertTitle>New version available</AlertTitle>
      <AlertDescription>Reload to get the latest changes.</AlertDescription>
      <AlertAction>
        <Button size="xs">Reload</Button>
      </AlertAction>
    </Alert>
  ),
});

export const Success = meta.story({
  args: { variant: 'success' },
});

export const Warning = meta.story({
  args: { variant: 'warning' },
});

export const Info = meta.story({
  args: { variant: 'info' },
});
