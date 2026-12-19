'use client';

import { IconPhoto } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';

import { ActiveRolls } from '#/features/home/components/active-rolls';
import { ExpiringFilm } from '#/features/home/components/expiring-film';
import { RollCounts } from '#/features/home/components/roll-counts';
import { SetupGuidance } from '#/features/home/components/setup-guidance';
import { useHome } from '#/features/home/hooks/use-home';

import { AddLinkButton } from '#/shared/components/list/add-link-button';
import { EmptyList } from '#/shared/components/list/empty-list';
import { ListHeader } from '#/shared/components/list/list-header';
import { ListLoadError } from '#/shared/components/list/list-load-error';
import { ListSkeleton } from '#/shared/components/list/list-skeleton';

export function Home() {
  const translate = useTranslations('home');
  const shell = useTranslations('shell.nav');
  const { data, isPending, isError, isRefetching, refetch } = useHome();
  return (
    <div className="flex flex-col">
      <ListHeader title={shell('home')}>
        <div className="flex gap-2">
          <AddLinkButton
            href="/gear/cameras/new"
            label={translate('addCamera')}
            variant="outline"
          />
          <AddLinkButton href="/film/rolls/new" label={translate('addRolls')} />
        </div>
      </ListHeader>
      <div className="flex flex-col gap-6 p-6">
        {isPending && <ListSkeleton label={translate('loading')} />}
        {isError && (
          <ListLoadError
            message={translate('loadFailed')}
            isRetrying={isRefetching}
            onRetry={() => void refetch()}
          />
        )}
        {data && <SetupGuidance rolls={data} />}
        {data &&
          (data.length === 0 ? (
            <EmptyList
              icon={<IconPhoto aria-hidden />}
              title={translate('emptyTitle')}
              description={translate('emptyDescription')}
            />
          ) : (
            // A new Home section goes here and takes the same rolls.
            <>
              <RollCounts rolls={data} />
              <ActiveRolls rolls={data} />
              <ExpiringFilm rolls={data} />
            </>
          ))}
      </div>
    </div>
  );
}
