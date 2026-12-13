import type { ComponentProps } from 'react';

import type { FilmStock } from '@roll-bound/contracts';
import { Badge } from '@roll-bound/ui/components/badge';
import { Button } from '@roll-bound/ui/components/button';
import { Spinner } from '@roll-bound/ui/components/spinner';

export function FilmStockStatusBadge({
  status,
  className,
}: {
  status: FilmStock['status'];
  className?: string;
}) {
  return (
    <Badge
      variant={status === 'active' ? 'default' : 'secondary'}
      className={className}
    >
      {status === 'active' ? 'Active' : 'Archived'}
    </Badge>
  );
}

export function FilmStockStatusButton({
  status,
  isPending = false,
  disabled,
  ...props
}: {
  status: FilmStock['status'];
  isPending?: boolean;
} & Omit<ComponentProps<typeof Button>, 'variant' | 'children' | 'className'>) {
  return (
    <Button
      type="button"
      {...props}
      variant={status === 'active' ? 'destructive' : 'secondary'}
      className={
        status === 'active'
          ? 'min-w-28 text-[color-mix(in_oklab,var(--destructive),var(--foreground)_25%)]'
          : 'min-w-28'
      }
      disabled={disabled || isPending}
    >
      {isPending && <Spinner aria-hidden />}
      {status === 'active' ? 'Archive' : 'Restore'}
    </Button>
  );
}
