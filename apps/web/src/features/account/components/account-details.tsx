import { useTranslations } from 'next-intl';

import type { SessionUser } from '@roll-bound/contracts';

import { DetailsCard } from '#/shared/components/details-card';
import { ListHeader } from '#/shared/components/list/list-header';
import { UserAvatar } from '#/shared/components/user-avatar';

import { CloseAccountSection } from './close-account-section';
import { LanguageSection } from './language-section';
import { PasswordSection } from './password-section';
import { ThemeSection } from './theme-section';

/** The Account screen of both workspaces. */
export function AccountDetails({ user }: { user: SessionUser }) {
  const translate = useTranslations('account');
  return (
    <div className="flex flex-col">
      <ListHeader title={translate('title')} />
      <div className="flex w-full max-w-3xl flex-col gap-4 p-6">
        <DetailsCard title={translate('profile')}>
          {/* A name and an email need no labels: read them as one identity block. */}
          <div className="flex items-center gap-4">
            <UserAvatar
              user={user}
              className="size-16 **:data-[slot=avatar-fallback]:text-lg"
            />
            <div className="min-w-0">
              <p className="font-heading text-base font-medium wrap-break-word">
                {user.name}
              </p>
              <p className="wrap-break-word text-muted-foreground">
                {user.email}
              </p>
            </div>
          </div>
        </DetailsCard>
        <DetailsCard title={translate('password.title')}>
          <PasswordSection email={user.email} />
        </DetailsCard>
        <DetailsCard title={translate('theme.title')}>
          <ThemeSection />
        </DetailsCard>
        <DetailsCard title={translate('language.title')}>
          <LanguageSection />
        </DetailsCard>
        <DetailsCard title={translate('close.title')}>
          <CloseAccountSection role={user.role} />
        </DetailsCard>
      </div>
    </div>
  );
}
