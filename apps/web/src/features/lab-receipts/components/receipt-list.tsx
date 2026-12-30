'use client';

import { IconDots, IconReceipt } from '@tabler/icons-react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import type { LabReceipt } from '@roll-bound/contracts';
import { Badge } from '@roll-bound/ui/components/badge';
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
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@roll-bound/ui/components/table';

import { ReceiptDeleteDialog } from '#/features/lab-receipts/components/receipt-delete-dialog';
import {
  editReceiptPath,
  LAB_RECEIPTS_PATH,
  labReceiptsQuery,
} from '#/features/lab-receipts/queries/lab-receipts.apis';

import {
  useFormatDate,
  useFormatPrice,
} from '#/shared/components/details-card';
import { AddLinkButton } from '#/shared/components/list/add-link-button';
import { EmptyList } from '#/shared/components/list/empty-list';
import { ListFrame } from '#/shared/components/list/list-frame';
import { ListHeader } from '#/shared/components/list/list-header';
import { ListLoadError } from '#/shared/components/list/list-load-error';
import { ListPagination } from '#/shared/components/list/list-pagination';
import { ListSkeleton } from '#/shared/components/list/list-skeleton';
import {
  paginate,
  type PagingView,
  readPaging,
  writePaging,
} from '#/shared/lib/list/paging';

export function ReceiptList() {
  const translate = useTranslations('labReceipts');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = useQuery(labReceiptsQuery);
  const [deleting, setDeleting] = useState<LabReceipt | null>(null);

  const paging = readPaging(searchParams);
  const go = (view: PagingView) => {
    const params = new URLSearchParams();
    writePaging(params, view);
    const search = params.toString();
    router.replace(search ? `${pathname}?${search}` : pathname);
  };
  const paged = {
    ...paginate(query.data ?? [], paging),
    setPage: (page: number) => go({ ...paging, page }),
    setPageSize: (pageSize: number) => go({ page: 1, pageSize }),
  };

  return (
    <div className="flex flex-col">
      <ListHeader title={translate('title')}>
        <AddLinkButton
          href={`${LAB_RECEIPTS_PATH}/new`}
          label={translate('add')}
        />
      </ListHeader>
      <div className="flex flex-col gap-4 p-6">
        {query.isPending && <ListSkeleton label={translate('loading')} />}
        {query.isError && (
          <ListLoadError
            message={translate('loadFailed')}
            isRetrying={query.isRefetching}
            onRetry={() => void query.refetch()}
          />
        )}
        {query.isSuccess && (
          <div className="flex animate-in flex-col gap-3 duration-200 fade-in-0 motion-reduce:animate-none">
            <p aria-live="polite" className="text-sm text-muted-foreground">
              {translate('count', { count: query.data.length })}
            </p>
            <ListFrame>
              {query.data.length === 0 ? (
                <EmptyList
                  icon={<IconReceipt aria-hidden />}
                  title={translate('emptyTitle')}
                  description={translate('emptyDescription')}
                />
              ) : (
                <ReceiptTable
                  receipts={paged.pageRows}
                  onDelete={setDeleting}
                />
              )}
              <ListPagination paging={paged} />
            </ListFrame>
          </div>
        )}
        {deleting && (
          <ReceiptDeleteDialog
            receipt={deleting}
            onClose={() => setDeleting(null)}
          />
        )}
      </div>
    </div>
  );
}

function ReceiptTable({
  receipts,
  onDelete,
}: {
  receipts: LabReceipt[];
  onDelete: (receipt: LabReceipt) => void;
}) {
  const translate = useTranslations('labReceipts');
  const formatDate = useFormatDate();
  const formatPrice = useFormatPrice();
  return (
    <Table>
      <TableCaption className="sr-only">{translate('title')}</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">{translate('orderCode')}</TableHead>
          <TableHead scope="col">{translate('date')}</TableHead>
          <TableHead scope="col">{translate('lab')}</TableHead>
          <TableHead scope="col">{translate('total')}</TableHead>
          <TableHead scope="col">{translate('rolls')}</TableHead>
          <TableHead scope="col">
            <span className="sr-only">{translate('actions')}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {receipts.map((receipt, index) => {
          const total = formatPrice(receipt.total);
          // Told apart from a receipt with the same total.
          const name = [
            total,
            receipt.date && formatDate(receipt.date),
            receipt.labName,
            receipt.orderCode,
          ]
            .filter(Boolean)
            .join(', ');
          return (
            <TableRow
              key={receipt.id}
              className="even:bg-muted/50 focus-within:bg-primary/5 hover:bg-primary/5"
            >
              <TableCell className="w-48 wrap-break-word whitespace-normal">
                <Link
                  href={editReceiptPath(receipt.id)}
                  className="font-medium underline-offset-4 hover:underline focus-visible:underline"
                  // A dash alone does not say where the link goes.
                  aria-label={receipt.orderCode ? undefined : name}
                >
                  {receipt.orderCode ?? '—'}
                </Link>
              </TableCell>
              <TableCell className="w-36">
                {receipt.date ? formatDate(receipt.date) : '—'}
              </TableCell>
              <TableCell className="whitespace-normal">
                <div className="flex items-center gap-2">
                  {receipt.labName ?? '—'}
                  {receipt.labStatus === 'archived' && (
                    <Badge variant="outline">{translate('archived')}</Badge>
                  )}
                </div>
              </TableCell>
              <TableCell className="w-36 tabular-nums">{total}</TableCell>
              <TableCell className="w-24 tabular-nums">
                {receipt.rollIds.length}
              </TableCell>
              <TableCell className="w-12">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-11 text-muted-foreground hover:text-foreground aria-expanded:text-foreground"
                        aria-label={translate('actionsFor', {
                          number: index + 1,
                          name,
                        })}
                      />
                    }
                  >
                    <IconDots />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-30">
                    <DropdownMenuItem
                      render={<Link href={editReceiptPath(receipt.id)} />}
                    >
                      {translate('editAction')}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => onDelete(receipt)}
                    >
                      {translate('delete.delete')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
