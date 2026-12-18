import { useTranslations } from 'next-intl';
import Link from 'next/link';

import {
  Alert,
  AlertAction,
  AlertDescription,
} from '@roll-bound/ui/components/alert';
import { Button, buttonVariants } from '@roll-bound/ui/components/button';
import { Skeleton } from '@roll-bound/ui/components/skeleton';

import type { GearNoun } from '#/features/gear/common/constants/gear.constants';

import { isNotFound } from '#/shared/lib/api-client';

type EditScreenStateProps = {
  noun: GearNoun['one'];
  /** The list, and what the way back to it says. */
  list: { path: string; label: string };
  isLoading: boolean;
  error: unknown;
  isRetrying: boolean;
  onRetry: () => void;
};

/** An Edit screen before it has its item: loading, failed or not found. */
export function EditScreenState({
  noun,
  list,
  isLoading,
  error,
  isRetrying,
  onRetry,
}: EditScreenStateProps) {
  const translate = useTranslations('gear.editState');
  const translateCommon = useTranslations('common');
  const isMissing = !isLoading && isNotFound(error);
  const back = (
    <Link
      href={list.path}
      className={buttonVariants({ variant: 'outline', size: 'sm' })}
    >
      {list.label}
    </Link>
  );

  return (
    <div className="flex flex-col">
      <div className="flex h-12 shrink-0 items-center justify-between gap-4 border-b px-8">
        <h1 className="truncate font-heading text-2xl">
          {translate('title', { type: noun })}
        </h1>
        {isLoading && <Button disabled>{translate('save')}</Button>}
      </div>
      <div className="p-8">
        {isLoading ? (
          <div
            role="status"
            aria-busy="true"
            aria-label={translate('loading', { type: noun })}
          >
            <Skeleton className="h-96 w-full" />
          </div>
        ) : (
          <Alert variant="destructive">
            <AlertDescription>
              {isMissing
                ? translate('notFound', { type: noun })
                : translate('loadFailed', { type: noun })}
            </AlertDescription>
            <AlertAction>
              {!isMissing && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isRetrying}
                  onClick={onRetry}
                >
                  {isRetrying
                    ? translateCommon('retrying')
                    : translateCommon('retry')}
                </Button>
              )}
              {back}
            </AlertAction>
          </Alert>
        )}
      </div>
    </div>
  );
}
