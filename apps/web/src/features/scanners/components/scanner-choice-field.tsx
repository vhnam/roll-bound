'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter } from 'next/navigation';
import type { FieldValues } from 'react-hook-form';

import {
  fetchScanner,
  fetchScanners,
} from '#/features/scanners/queries/scanners.apis';

import type { FieldControlProps } from '#/shared/components/form/field-props';
import { SearchSelectField } from '#/shared/components/form/search-select-field';
import { addScreenUrl } from '#/shared/lib/form/return-draft';

export type ScannerChoiceFieldProps<
  Values extends FieldValues,
  Output,
> = FieldControlProps<Values, string, Output> & {
  label: string;
  currentScannerId?: string | null;
  publicOnly?: boolean;
  atLabIds?: readonly string[];
  defaultScannerId?: string | null;
  onAddScanner?: () => boolean | void;
  disabled?: boolean;
  required?: boolean;
  onValueChange?: () => void;
};

/** The scanner choice belongs to scanners; routes pass it to other features. */
export function ScannerChoiceField<Values extends FieldValues, Output>({
  control,
  name,
  label,
  currentScannerId,
  publicOnly,
  atLabIds,
  defaultScannerId,
  onAddScanner,
  ...props
}: ScannerChoiceFieldProps<Values, Output>) {
  const translate = useTranslations('scanners');
  const router = useRouter();
  const pathname = usePathname();
  const scanners = useQuery({
    queryKey: ['scanners'],
    queryFn: ({ signal }) => fetchScanners(signal),
  });
  const missing =
    !!currentScannerId &&
    !!scanners.data &&
    !scanners.data.some((scanner) => scanner.id === currentScannerId);
  const current = useQuery({
    queryKey: ['scanners', currentScannerId],
    queryFn: ({ signal }) => fetchScanner(currentScannerId!, signal),
    enabled: missing,
  });
  const choices = [
    ...(scanners.data ?? []),
    ...(missing && current.data ? [current.data] : []),
  ]
    .filter(
      (scanner) =>
        (!publicOnly || scanner.scope === 'public') &&
        (scanner.status === 'active' || scanner.id === currentScannerId)
    )
    .sort(
      (left, right) =>
        Number(!!atLabIds?.includes(right.id)) -
          Number(!!atLabIds?.includes(left.id)) ||
        left.name.localeCompare(right.name, 'en', { sensitivity: 'base' })
    )
    .map((scanner) => {
      const atLab = !!atLabIds?.includes(scanner.id);
      const tags = [
        scanner.scope === 'personal' && translate('mine'),
        scanner.status === 'archived' && translate('archived'),
        atLab && scanner.id === defaultScannerId && translate('defaultAtLab'),
      ].filter(Boolean);
      return {
        value: scanner.id,
        label: tags.length
          ? `${scanner.name} (${tags.join(', ')})`
          : scanner.name,
        group: atLabIds
          ? atLab
            ? translate('atThisLab')
            : translate('otherScanners')
          : undefined,
      };
    });
  return (
    <SearchSelectField
      {...props}
      control={control}
      name={name}
      label={label}
      placeholder={translate('searchChoice')}
      noMatchText={translate('noMatching')}
      options={[
        ...choices,
        {
          value: 'add-new-scanner',
          label: translate('add'),
          pinned: true,
          action: true,
          content: (
            <span className="flex w-full items-center justify-center border border-input px-3 py-2 font-medium text-popover-foreground group-data-highlighted/action:bg-accent group-data-highlighted/action:text-accent-foreground">
              {translate('add')}
            </span>
          ),
          onSelect: () => {
            if (onAddScanner?.() !== false)
              router.push(
                addScreenUrl(
                  publicOnly ? '/admin/scanners/new' : '/film/scanners/new',
                  pathname
                )
              );
          },
        },
      ]}
    />
  );
}
