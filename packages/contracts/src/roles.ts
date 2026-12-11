// The role of an account. `admin` also opens the Admin Workspace (spec-workspaces.md).
export const ROLES = ['user', 'admin'] as const;

export type Role = (typeof ROLES)[number];
