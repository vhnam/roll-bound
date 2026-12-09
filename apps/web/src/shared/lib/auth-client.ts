import { createAuthClient } from 'better-auth/react';
import { env } from '@/shared/lib/env';

export const authClient = createAuthClient({
  baseURL: env.NEXT_PUBLIC_API_URL,
});
