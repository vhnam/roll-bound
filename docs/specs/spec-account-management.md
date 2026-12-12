# Account Management

The **Account** screen is where a signed-in person sees their profile, sets their password, chooses the theme, and archives or deletes the account. It depends on [Workspaces and Roles](spec-workspaces.md). Choosing a language is in [Language](spec-language.md).

The decisions behind this specification are recorded in [docs/decisions/account-management.md](../decisions/account-management.md).

**Status:** draft. The requirements are the sections up to “Out of scope”. “Design” is a recommendation.

**Desktop first.** As in the rest of the app, phone layouts are deferred.

## Access

- The account menu in the sidebar footer has an **Account** item above **Sign out**. It opens the Account screen.
- Both roles have it, in both workspaces. Opening it does not change the workspace: `/account` in the User Workspace, `/admin/account` in the Admin Workspace.
- A signed-out visitor goes to sign-in, then back.

## Profile

- Shows name, email and avatar. Without a picture, or when the picture fails to load, the avatar shows the initials.
- Read only.

## Password

The screen offers one of two forms, decided by whether the account has a password.

| Account                           | Form            | Fields                                          |
| --------------------------------- | --------------- | ----------------------------------------------- |
| Has a password                    | Change password | Current password, new password, confirm new one |
| No password (such as Google only) | Create password | New password, confirm new one                   |

- A new password has 8 to 128 characters, as at sign-up. The confirmation must match.
- A wrong current password changes nothing and shows an error.
- A successful change or creation signs out every other session, keeps the current one, clears the form and confirms.
- After creating a password, the screen offers Change password. The person can sign in with email and password, and still with Google.

## Theme

- The choices are Light, Dark and System. The default is System.
- There is no keyboard shortcut for the theme.
- A choice applies at once, without a Save button or a sign-out, and survives a reload.
- The theme is stored in the browser. Another browser or device has its own.
- System follows the operating system, including changes while the app is open.

## Archive and delete

Both actions ask for confirmation first, and both sign out every session. Each affects only the signed-in account.

| Action  | What happens to the data     | Can it be undone          |
| ------- | ---------------------------- | ------------------------- |
| Archive | All of it is kept.           | Yes, by signing in again. |
| Delete  | The account and its data go. | No.                       |

- An administrator cannot delete the account, because only the operator removes the admin role ([Workspaces and Roles](spec-workspaces.md)). The screen says so in place of the Delete action. After the operator sets the role to `user`, the account can be deleted. Archive is not affected.
- Delete removes everything the account owns, at once and permanently. Public catalog data stays.
- To delete, a person with a password enters it. Without a password, they must have signed in within the last day.
- The delete confirmation says that it cannot be undone.
- After either action, the sign-in page says which happened. Signing in to an archived account says once that it is restored.
- After deletion, the same email can sign up again as a new, empty account.

## Out of scope

Editing name, email or avatar, email verification, linking or unlinking Google, a list of sessions, syncing the theme between devices, and choosing a language.

## Design

### Reuse analysis

- **Existing patterns reviewed:** `SidebarAccount`, `passwordSchema`, `PasswordInput`, the form `<X>Field` components, the auth proxy, `ThemeProvider` (`next-themes`).
- **Chosen approach:** Extend. One Account screen in `features/account`, rendered by two thin routes. What it shares with `features/auth` moves to `shared/`.
- **Duplication risk:** Low.

### Password

- Whether there is a password: `GET /list-accounts` has a `credential` entry.
- Change: Better Auth `POST /change-password` with `revokeOtherSessions: true`.
- Create: Better Auth's `setPassword` is server-only, so the API needs one route that requires a session and calls it, then revokes the other sessions. It fails if a password already exists. Its request shape and error codes go in `@roll-bound/contracts`.
- Add the three routes to the web proxy allowlists.

### Theme

`useTheme()` from the existing provider. Nothing new to store.

### Archive and delete

- Archive: an `archivedAt` field on the Better Auth user (`input: false`). One API route sets it and revokes every session. Creating a new session clears it.
- Delete: Better Auth `POST /delete-user`, already enabled. Add it to the web proxy allowlist. The app tables cascade from `user`, and every new personal table must do the same.
- Better Auth accepts a recent session without the password, so the API needs a check that requires it from an account that has one.

## Acceptance criteria

| ID   | Action                                                     | Observable result                                                         |
| ---- | ---------------------------------------------------------- | ------------------------------------------------------------------------- |
| AC1  | A user, then an administrator, chooses Account.            | The screen opens in the current workspace with their name, email, avatar. |
| AC2  | A password account changes its password.                   | The old password fails at sign-in, the new one works, other sessions end. |
| AC3  | It submits a wrong current password.                       | An error shows and the password is unchanged.                             |
| AC4  | A Google-only account creates a password.                  | Email and password sign-in works, so does Google, and the form is Change. |
| AC5  | An account with a password calls the create route itself.  | Refused. The password is unchanged.                                       |
| AC6  | A signed-out visitor calls the create route.               | 401.                                                                      |
| AC7  | Someone picks Dark, then System, and reloads.              | The choice holds, with no flash of the other theme.                       |
| AC11 | Someone archives the account, then signs in again.         | All sessions ended. After sign-in, the data is as before.                 |
| AC12 | Someone deletes the account.                               | Their data is gone, and the old credentials do not sign in.               |
| AC13 | A password account requests deletion without the password. | Refused. Nothing changes.                                                 |
| AC14 | An administrator requests deletion, with the password.     | Refused. Nothing changes. The screen offers no Delete action.             |
