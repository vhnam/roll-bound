import { createAuthClient } from 'better-auth/react';

// No baseURL: requests go to this app's own /api/auth, the proxy in src/app/api/auth.
export const authClient = createAuthClient();
