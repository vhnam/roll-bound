import { useQuery } from '@tanstack/react-query';

import { authClient } from '#/shared/lib/auth/auth-client';

/** Whether the account signs in with a password; an account made with Google alone does not. */
export function useHasPassword() {
  return useQuery({
    queryKey: ['account', 'has-password'],
    queryFn: async () => {
      const { data, error } = await authClient.listAccounts();
      if (error) throw new Error(error.message);
      return data.some((account) => account.providerId === 'credential');
    },
  });
}
