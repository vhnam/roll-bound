'use client';

import { IconDots } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { Button } from '@roll-bound/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@roll-bound/ui/components/dropdown-menu';
import { Spinner } from '@roll-bound/ui/components/spinner';

import type { FilmStockStatusActions } from '#/features/film-stocks/hooks/use-film-stock-status';
import { useFilmStockWorkspace } from '#/features/film-stocks/hooks/use-film-stock-workspace';
import type { FilmStock } from '#/features/film-stocks/queries';

export function FilmStockRowMenu({
  stock,
  actions,
}: {
  stock: FilmStock;
  actions: FilmStockStatusActions;
}) {
  const translate = useTranslations('filmStocks');
  const workspace = useFilmStockWorkspace();
  const isPending = actions.isPending(stock.id);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="size-11 text-muted-foreground hover:text-foreground aria-expanded:text-foreground"
            aria-label={translate('actionsFor', {
              title: `${stock.brand} ${stock.name}`,
            })}
          />
        }
      >
        {isPending ? <Spinner aria-hidden /> : <IconDots />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-30">
        <DropdownMenuItem
          disabled={isPending}
          render={<Link href={workspace.editPath(stock.id)} />}
        >
          {translate('editAction')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant={stock.status === 'active' ? 'destructive' : 'default'}
          disabled={isPending}
          onClick={() => actions.changeStatus(stock)}
        >
          {isPending && <Spinner aria-hidden />}
          {translate(stock.status === 'active' ? 'archive' : 'restore')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
