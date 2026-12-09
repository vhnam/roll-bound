import { Button } from '@roll-bound/ui/components/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@roll-bound/ui/components/card';

import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'UI/Card',
  component: Card,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  argTypes: { size: { control: 'select', options: ['default', 'sm'] } },
  render: (args) => (
    <Card {...args} className="w-80">
      <CardHeader>
        <CardTitle>Portra 400 · Roll 12</CardTitle>
        <CardDescription>Loaded in the Nikon FM2 on 2 Dec</CardDescription>
        <CardAction>
          <Button variant="ghost" size="sm">
            Edit
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>24 of 36 frames shot. Develop at the usual lab.</CardContent>
      <CardFooter>
        <Button size="sm">Mark as finished</Button>
      </CardFooter>
    </Card>
  ),
});

export const Default = meta.story();

export const Small = meta.story({ args: { size: 'sm' } });
