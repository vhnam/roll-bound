import type { SessionUser } from '@roll-bound/contracts';

import { UserAvatar } from '#/features/auth/components/user-avatar';
import { DetailsCard } from '#/shared/components/details-card';
import { ListHeader } from '#/shared/components/list-header';

import { CloseAccountSection } from './close-account-section';
import { PasswordSection } from './password-section';
import { ThemeSection } from './theme-section';

/** The Account screen of both workspaces. */
export function AccountScreen({ user }: { user: SessionUser }) {
  return (
    <div className="flex flex-col">
      <ListHeader title="Account" />
      <div className="flex w-full max-w-3xl flex-col gap-4 p-6">
        <DetailsCard title="Profile">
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
        <DetailsCard title="Password">
          <PasswordSection email={user.email} />
        </DetailsCard>
        <DetailsCard title="Theme">
          <ThemeSection />
        </DetailsCard>
        <DetailsCard title="Archive and delete">
          <CloseAccountSection role={user.role} />
        </DetailsCard>
      </div>
    </div>
  );
}
