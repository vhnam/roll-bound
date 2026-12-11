import { createAuthClient } from 'better-auth/react';

import type { Role } from '@roll-bound/contracts';

// No baseURL: requests go to this app's own /api/auth, the proxy in src/app/api/auth.
export const authClient = createAuthClient();

/** The signed-in user, as the session lookup returns it (server/auth/session.ts). */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: Role;
};
