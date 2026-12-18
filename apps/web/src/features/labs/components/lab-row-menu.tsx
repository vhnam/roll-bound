'use client';

import { IconDots } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import type { Lab } from '@roll-bound/contracts';
import { Button } from '@roll-bound/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@roll-bound/ui/components/dropdown-menu';
import { Spinner } from '@roll-bound/ui/components/spinner';

import type { LabStatusActions } from '#/features/labs/hooks/use-lab-status';
import { useLabWorkspace } from '#/features/labs/hooks/use-lab-workspace';

export function LabRowMenu({
  lab,
  actions,
}: {
  lab: Lab;
  actions: LabStatusActions;
}) {
  const translate = useTranslations('labs');
  const workspace = useLabWorkspace();
  const isPending = actions.isPending(lab.id);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="size-11 text-muted-foreground hover:text-foreground aria-expanded:text-foreground"
            aria-label={translate('actionsFor', { name: lab.name })}
          />
        }
      >
        {isPending ? <Spinner aria-hidden /> : <IconDots />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-30">
        <DropdownMenuItem
          disabled={isPending}
          render={<Link href={workspace.editPath(lab.id)} />}
        >
          {translate('editAction')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant={lab.status === 'active' ? 'destructive' : 'default'}
          disabled={isPending}
          onClick={() => actions.changeStatus(lab)}
        >
          {isPending && <Spinner aria-hidden />}
          {translate(lab.status === 'active' ? 'archive' : 'restore')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
