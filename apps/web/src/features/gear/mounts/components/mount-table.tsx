import { IconDots } from '@tabler/icons-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { Button } from '@roll-bound/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@roll-bound/ui/components/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@roll-bound/ui/components/table';

import { editMountPath } from '#/features/gear/mounts/constants/mounts.constants';
import { mountExcerpt } from '#/features/gear/mounts/lib/mount-excerpt';
import type { AdminMount } from '#/features/gear/mounts/queries';

type MountTableProps = {
  mounts: AdminMount[];
  onDelete: (mount: AdminMount) => void;
};

/** The rows of the mount list, under the tinted header row. */
export function MountTable({ mounts, onDelete }: MountTableProps) {
  return (
    <Table>
      <TableHeader>
        {/* The primary tint of a list's header, as on the camera list's filter bar. */}
        <TableRow className="border-l-2 border-l-primary bg-primary/10 text-foreground/70 hover:bg-primary/10">
          <TableHead className="font-semibold text-foreground">Name</TableHead>
          <TableHead className="font-semibold text-foreground">
            Description
          </TableHead>
          <TableHead className="w-36 min-w-36 font-semibold text-foreground">
            Used by
          </TableHead>
          <TableHead className="w-12">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {mounts.map((mount) => (
          <MountRow
            key={mount.id}
            mount={mount}
            onDelete={() => onDelete(mount)}
          />
        ))}
      </TableBody>
    </Table>
  );
}

type MountRowProps = { mount: AdminMount; onDelete: () => void };

function MountRow({ mount, onDelete }: MountRowProps) {
  const router = useRouter();
  return (
    <TableRow
      className="cursor-pointer even:bg-muted/50 focus-within:bg-primary/5 hover:bg-primary/5"
      onClick={(event) => {
        // The link and the menu (portaled, but its events bubble here) act on their own.
        if ((event.target as Element).closest('button, a, [role="menu"]'))
          return;
        router.push(editMountPath(mount.id));
      }}
    >
      <TableCell>
        <Link
          href={editMountPath(mount.id)}
          className="flex min-h-11 items-center py-1 font-medium hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {mount.name}
        </Link>
      </TableCell>
      <TableCell
        className="max-w-md truncate text-muted-foreground"
        title={mountExcerpt(mount.description)}
      >
        {mountExcerpt(mount.description)}
      </TableCell>
      {/* One width, so a count that changes shifts no column. */}
      <TableCell className="w-36 min-w-36 text-muted-foreground">
        {mount.gearCount > 0 ? `Used by ${mount.gearCount}` : 'Not used'}
      </TableCell>
      <TableCell className="w-12 text-right">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="size-11 text-muted-foreground hover:text-foreground aria-expanded:text-foreground"
                aria-label={`Actions for ${mount.name}`}
              />
            }
          >
            <IconDots />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-30">
            <DropdownMenuItem
              onClick={() => router.push(editMountPath(mount.id))}
            >
              Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={onDelete}>
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}
