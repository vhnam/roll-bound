'use client';

import { IconDots } from '@tabler/icons-react';
import Link from 'next/link';

import { Button } from '@roll-bound/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@roll-bound/ui/components/dropdown-menu';
import { toast } from '@roll-bound/ui/components/toast';

import { filmStockEditPath } from '#/features/film-stocks/constants/film-stocks.constants';
import type { FilmStock } from '#/features/film-stocks/queries';
import { useUpdateFilmStockMutation } from '#/features/film-stocks/queries';
import {
  toFilmStockFields,
  toFilmStockFormValues,
} from '#/features/film-stocks/schema/film-stock-form.schema';

export function FilmStockRowMenu({ stock }: { stock: FilmStock }) {
  const updateStock = useUpdateFilmStockMutation();
  const isPending = updateStock.isPending;

  async function changeArchiveStatus() {
    try {
      await updateStock.mutateAsync({
        id: stock.id,
        ...toFilmStockFields(toFilmStockFormValues(stock)),
        status: stock.status === 'active' ? 'archived' : 'active',
        expectedVersion: stock.version,
      });
      toast.add({
        title:
          stock.status === 'active'
            ? 'Film stock archived.'
            : 'Film stock restored.',
        type: 'success',
      });
    } catch {
      toast.add({
        title: 'Could not change the film stock status.',
        type: 'error',
      });
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="size-11 text-muted-foreground hover:text-foreground aria-expanded:text-foreground"
            aria-label={`Actions for ${stock.brand} ${stock.name}`}
          />
        }
      >
        <IconDots />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-30">
        <DropdownMenuItem
          disabled={isPending}
          render={<Link href={filmStockEditPath(stock.id)} />}
        >
          Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={isPending} onClick={changeArchiveStatus}>
          {stock.status === 'active' ? 'Archive' : 'Restore'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
