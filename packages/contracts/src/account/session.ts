import type { Role } from './roles';

/** The signed-in user, as GET /api/auth/get-session returns it. */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: Role;
};
