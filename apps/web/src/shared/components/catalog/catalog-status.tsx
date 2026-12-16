import type { ComponentProps } from 'react';

import { Badge } from '@roll-bound/ui/components/badge';
import { Button } from '@roll-bound/ui/components/button';
import { Spinner } from '@roll-bound/ui/components/spinner';

import type { CatalogItem } from '#/shared/lib/catalog/catalog-scope';

export function CatalogStatusBadge({
  status,
  className,
}: {
  status: CatalogItem['status'];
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

export function CatalogStatusButton({
  status,
  isPending = false,
  disabled,
  ...props
}: {
  status: CatalogItem['status'];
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
