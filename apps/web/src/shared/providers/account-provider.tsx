'use client';

import { createContext, type PropsWithChildren, useContext } from 'react';

const AccountContext = createContext<string | null>(null);

/** The signed-in account, as the server rendered it: what return drafts are bound to. */
export function AccountProvider({
  accountId,
  children,
}: PropsWithChildren<{ accountId: string }>) {
  return <AccountContext value={accountId}>{children}</AccountContext>;
}

export function useAccountId() {
  const accountId = useContext(AccountContext);
  if (!accountId) throw new Error('AccountProvider is missing.');
  return accountId;
}
