'use client';

import { IconLoader } from '@tabler/icons-react';
import { cn } from 'cn';

import { useUiMessages } from '@roll-bound/ui/providers/ui-messages';
function Spinner({ className, ...props }: React.ComponentProps<'svg'>) {
  const messages = useUiMessages();
  return (
    <IconLoader
      data-slot="spinner"
      role="status"
      aria-label={messages.loading}
      className={cn('size-4 animate-spin', className)}
      {...props}
    />
  );
}

export { Spinner };
