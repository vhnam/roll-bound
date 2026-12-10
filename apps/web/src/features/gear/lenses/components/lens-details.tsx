'use client';

import { IconAperture, IconDots, IconPencil } from '@tabler/icons-react';
import Link from 'next/link';
import { Fragment, type ReactNode } from 'react';

import {
  CONDITION_LABELS,
  formatFocalLength,
  formatMaxAperture,
  gearTitle,
  OWNERSHIP_LABELS,
} from '@/features/gear/common';
import { DeleteLensDialog } from '@/features/gear/lenses/components/delete-lens-dialog';
import { FavoriteButton } from '@/features/gear/lenses/components/favorite-button';
import {
  LENSES_PATH,
  lensEditPath,
} from '@/features/gear/lenses/constants/lenses.constants';
import { useLensDetails } from '@/features/gear/lenses/hooks/use-lens-details';
import { mountLabel } from '@/features/gear/lenses/lib/lens-inventory';
import type { Lens } from '@/features/gear/lenses/queries';
import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Badge } from '@roll-bound/ui/components/badge';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Card, CardContent } from '@roll-bound/ui/components/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@roll-bound/ui/components/dropdown-menu';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@roll-bound/ui/components/empty';
import { Skeleton } from '@roll-bound/ui/components/skeleton';
import { RichTextView } from '@roll-bound/ui/composed/rich-text-editor';
import { fromIsoDate } from '@roll-bound/ui/lib/iso-date';

const formatDate = (isoDate: string) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
    fromIsoDate(isoDate)
  );

/** A card with the same tinted heading band as the lens form's sections. */
function DetailsCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Card className="pt-0">
      <h2 className="border-b bg-muted/50 px-4 py-3 font-heading text-sm font-medium">
        {title}
      </h2>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

/** Label and value pairs; a missing value reads "Not recorded". */
function DetailsList({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[12rem_1fr] gap-x-4 gap-y-3">
      {rows.map(([label, value]) => (
        <Fragment key={label}>
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 wrap-break-word">
            {value ?? (
              <span className="text-muted-foreground">Not recorded</span>
            )}
          </dd>
        </Fragment>
      ))}
    </dl>
  );
}

/** The Lens details screen. */
export function LensDetails({ id }: { id: string }) {
  const details = useLensDetails(id);
  const { lens } = details;

  if (details.status === 'loading') {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading the lens"
        className="flex flex-col gap-4 p-8"
      >
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (details.status === 'notFound') {
    return (
      <div className="p-8">
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <IconAperture aria-hidden />
            </EmptyMedia>
            <EmptyTitle>Lens not found</EmptyTitle>
            <EmptyDescription>
              It may have been deleted, or the link is wrong.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link
              href={LENSES_PATH}
              className={buttonVariants({ variant: 'outline' })}
            >
              Back to lenses
            </Link>
          </EmptyContent>
        </Empty>
      </div>
    );
  }

  if (details.status === 'error' || !lens) {
    return (
      <div className="p-8">
        <Alert variant="destructive">
          <AlertDescription>Couldn't load this lens.</AlertDescription>
          <AlertAction>
            <Button
              variant="outline"
              size="sm"
              disabled={details.isRetrying}
              onClick={details.retry}
            >
              {details.isRetrying ? 'Retrying…' : 'Retry'}
            </Button>
          </AlertAction>
        </Alert>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-4 border-b px-8 py-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-2">
            <h1 className="truncate font-heading text-2xl">
              {gearTitle(lens)}
            </h1>
            {lens.ownership === 'previouslyOwned' && (
              <Badge variant="secondary">Previously owned</Badge>
            )}
          </div>
          {lens.nickname && (
            <p className="text-muted-foreground">
              {lens.brand} {lens.model}
            </p>
          )}
        </div>
        <LensActions lens={lens} details={details} />
      </div>

      <div className="flex flex-col gap-6 p-8">
        <DetailsCard title="Specifications">
          <DetailsList
            rows={[
              ['Brand', lens.brand],
              ['Model', lens.model],
              ['Your name for this lens', lens.nickname],
              ['Focal length', formatFocalLength(lens)],
              ['Maximum aperture', formatMaxAperture(lens)],
              ['Mount', mountLabel(lens)],
            ]}
          />
        </DetailsCard>

        <DetailsCard title="Aperture markings">
          {lens.apertures.length > 0 ? (
            <ul aria-label="Aperture markings" className="flex flex-wrap gap-2">
              {lens.apertures.map((value) => (
                <li
                  key={value}
                  className="flex h-8 items-center border border-primary/50 bg-primary/10 px-2.5 font-mono"
                >
                  f/{value}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">Not recorded</p>
          )}
        </DetailsCard>

        <DetailsCard title="Ownership & condition">
          <DetailsList
            rows={[
              ['Ownership', OWNERSHIP_LABELS[lens.ownership]],
              [
                'Serial number',
                lens.serialNumber && (
                  <span className="font-mono">{lens.serialNumber}</span>
                ),
              ],
              ['Condition', lens.condition && CONDITION_LABELS[lens.condition]],
              [
                'Purchase date',
                lens.purchaseDate && formatDate(lens.purchaseDate),
              ],
              [
                'Purchase price',
                lens.purchasePrice && (
                  <span className="font-mono">
                    {lens.purchasePrice.amount} {lens.purchasePrice.currency}
                  </span>
                ),
              ],
              ['Notes', lens.notes && <RichTextView value={lens.notes} />],
            ]}
          />
        </DetailsCard>
      </div>

      <DeleteLensDialog
        deletion={details.deletion}
        onMarkNoLongerOwned={details.changeOwnership}
      />
    </div>
  );
}

type LensActionsProps = {
  lens: Lens;
  details: ReturnType<typeof useLensDetails>;
};

function LensActions({ lens, details }: LensActionsProps) {
  const { pending } = details;
  return (
    <div className="flex shrink-0 items-center gap-2">
      <FavoriteButton
        lens={lens}
        pending={pending}
        onToggle={() => details.toggleFavorite(lens)}
      />
      <Link
        href={lensEditPath(lens.id)}
        className={buttonVariants({ variant: 'outline' })}
      >
        <IconPencil aria-hidden data-icon="inline-start" />
        Edit
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="icon"
              aria-label={`More actions for ${gearTitle(lens)}`}
            />
          }
        >
          <IconDots />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            disabled={pending !== undefined}
            onClick={() => details.changeOwnership(lens)}
          >
            {lens.ownership === 'owned' ? 'Mark as no longer owned' : 'Restore'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            disabled={pending !== undefined}
            onClick={() => details.deletion.open(lens)}
          >
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
