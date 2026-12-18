import type { Language } from './language';
import type { Role } from './roles';

/** The signed-in user, as GET /api/auth/get-session returns it. */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: Role;
  /** Unset until the person chooses; the device's language applies then. */
  language?: Language | null;
};
