# Workspaces and Roles

Rollbound has two workspaces in one web app: the **User Workspace**, where photographers manage their own gear, film and processing, and the **Admin Workspace**, where administrators maintain the shared reference data, such as the film stock catalog. This specification defines the two roles, the two workspaces, how an administrator moves between them, and the boundaries the server and the browser bundles must keep.

It does not define any administrative feature. Each one has its own specification and lives inside the Admin Workspace defined here: the film stock catalog in [Film Stocks](spec-film-stocks.md), the mount catalog in [Mounts](spec-mounts.md), the lab catalog in [Labs](spec-labs.md), and the scanner catalog in [Scanners](spec-scanners.md).

The decisions behind this specification are recorded in [docs/decisions/workspaces.md](../decisions/workspaces.md).

**Desktop first.** As in the rest of the app, phone layouts are deferred.

## Roles

| Role    | Who                               | Can use                                |
| ------- | --------------------------------- | -------------------------------------- |
| `user`  | Every account when it is created  | The User Workspace                     |
| `admin` | Accounts promoted by the operator | The User Workspace and Admin Workspace |

- Each account has exactly one role. A new account, by email or Google, starts as `user`.
- An administrator is also a photographer: their own gear and film work as for any user.
- The admin role grants no access to another account's personal data. There is no route, in either workspace, that reads or changes another account's gear, film or jobs.
- Only the operator changes a role, with a command run on the server (see “Assigning a role”). No screen and no API route changes a role. An account can never change its own role.
- The role values are defined once, in `@roll-bound/contracts`.

### Assigning a role

The operator runs an API CLI command with the account's email and the new role:

```sh
pnpm --filter @roll-bound/api user:set-role <email> admin
pnpm --filter @roll-bound/api user:set-role <email> user
```

- The command fails, and changes nothing, if no account has that email or the role is not one of the contract values.
- The change applies to the account's next request in either workspace. The account does not need to sign out.

## Workspaces

The workspace is decided by the web address alone, never by a stored preference.

| Workspace       | Addresses                                        | Who can open it          |
| --------------- | ------------------------------------------------ | ------------------------ |
| User Workspace  | `/` and every signed-in address outside `/admin` | Any signed-in account    |
| Admin Workspace | `/admin` and every address below it              | Signed-in administrators |

Each workspace has its own shell: its own sidebar navigation, top bar breadcrumbs and home screen. The two shells look alike, because they use the same `AppShell` from `shared/`, but neither shell lists the other's screens.

### User Workspace

- Home, then Gear with Cameras and Lenses. The Film group (Inventory, Rolls, Stocks, Labs and Scanners) follows as those features ship. New personal features add their links here.
- It shows no admin navigation, actions or screens, whatever the role.

### Admin Workspace

- `/admin` opens the admin home, with its title, “Admin”. The sidebar has Admin home, then the admin features that have shipped, such as Mounts. Before any has shipped, it has only Admin home.
- The sidebar and breadcrumbs start at Admin, so an administrator can always tell which workspace they are in.
- New admin features add their links here, without changing the User Workspace.

### Opening a workspace

| Visitor              | Opens a User Workspace address | Opens an Admin Workspace address |
| -------------------- | ------------------------------ | -------------------------------- |
| Signed out           | Sign-in page, then back here   | Sign-in page, then back here     |
| Signed in as `user`  | The screen                     | The app's “not found” page       |
| Signed in as `admin` | The screen                     | The screen                       |

- A `user` gets “not found”, not “forbidden”, so the admin addresses are not confirmed to exist. The page is the app's “not found” page, shown with status 200, because the shell placeholder has already started the response when the role is known.
- After sign-in, a visitor who was sent from an admin address returns there, and then sees the screen or “not found” by role.
- Each request checks the session and the role again. A session that has expired, or a role that was removed, takes effect on the next screen or request: a removed admin who opens or reloads an admin address gets “not found”, and their next admin API request is refused.
- When an admin API request is refused with 403 on a screen that is already open, the app shows the “not found” page, as when the address is reloaded. Unsaved values are dropped.
- The “not found” page offers a link to Home, so a `user` sent there after sign-in is not stuck.

### Switching workspaces

The workspace switcher is the sidebar header. It has the logo on the left, two lines of text, and, for an administrator, an up-and-down chevron on the right.

| Account | First line | Second line                                  | Header is                                    |
| ------- | ---------- | -------------------------------------------- | -------------------------------------------- |
| `user`  | Rollbound  | Tagline: “Analog Film Tracker”               | A link to Home. No chevron and no menu.      |
| `admin` | Rollbound  | Current workspace: “My workspace” or “Admin” | A menu button that opens the workspace menu. |

- The workspace menu opens beside the header. Under the label “Workspaces”, it lists “My workspace” and “Admin”, each with its icon, and marks the current one as selected. It has nothing else: no add action and no keyboard shortcuts, because Cmd+1 and Cmd+2 already switch browser tabs.
- The workspace name in the header is the one steady sign of the current workspace. There is no extra badge, toast or animation on switching.
- With the sidebar collapsed, the header shows only the logo. For an administrator, the logo opens the same menu, and its tooltip names the current workspace.
- The workspace switch is only in the header. The account menu has no switch.
- A `user` never sees a chevron, a menu or the word “Admin”.
- “Admin” opens `/admin`. “My workspace” opens `/`. Choosing the current workspace only closes the menu.
- While the other workspace loads, the menu closes, the header shows a spinner in place of the chevron (over the logo when the sidebar is collapsed), and the menu items are disabled, so a second switch cannot start. The window shows a placeholder of that workspace's shell within 100 ms, so a first switch, which loads new code, never looks stuck.
- The menu items are links, so a modified click (new tab, new window) works as for any link. A plain click navigates in place.
- Switching is plain navigation. It keeps the session, the account, the role and all data as they were. No sign-in, no new session and no stored setting.
- Using the browser's Back and Forward between the two workspaces works like any other navigation.

## Authorization

The API is the security boundary. The web app's checks decide what is shown and where a visitor is sent; they never replace a check in the API.

- Admin API routes live under `/api/admin/`. Every one of them requires a session and the `admin` role, read from the session the API looks up itself.
  - No session: 401, as for every private route.
  - A session without the `admin` role: 403, with the `FORBIDDEN` error code from `@roll-bound/contracts`. The response names no admin data.
- Personal routes keep scoping every read and write to the signed-in account, for every role. An admin who sends another account's gear ID gets the same “not found” as anyone else.
- Admin routes work only on system-owned data, such as mounts. They never read or change personal tables.
- The role is never taken from the request body, a query parameter, a header the browser can set, or a cookie other than the session.
- Sign-up and any account update ignore a `role` field in the request: the account stays `user`.
- The web proxy forwards `/api/admin/*` only for the admin routes the web app uses, listed explicitly in its allowlist like the gear routes. It does not check the role itself; the API does. A `user` who calls an admin route through the proxy, or straight at the API, is refused by the API.

## Resource isolation

Each workspace loads only what it needs. Separate folders are not enough; this is checked in a production build and in the browser.

- A User Workspace screen loads no JavaScript, styles or data that only the Admin Workspace uses, and the reverse.
- Neither workspace starts a request to the other's API routes, on load, in the background or by prefetch.
- The switch does not prefetch the other workspace. For a `user` it is not rendered at all, so nothing about the Admin Workspace reaches their browser beyond what every page shares.
- The root layout stays workspace-neutral: theme, tooltips, toasts and fonts only. Each workspace layout adds its own providers, such as the query client, so admin queries never share a cache with personal ones.
- A heavy dependency, such as the Tiptap editor or TanStack Table, is imported only by the feature that uses it, not by a shell, a provider or a shared barrel.
- Code in `shared/` imports nothing from a workspace shell or from a workspace's features.

## Shared functionality

Both workspaces use, without copies: authentication and the session, `@roll-bound/ui`, the API and auth proxies, `@roll-bound/contracts`, `shared/` utilities and providers, and domain features. A domain feature, such as mounts, can serve both workspaces: its personal screens are linked from the User Workspace and its admin screens from the Admin Workspace, with one set of types and rules in contracts.

## Design

This section is a recommendation for the plan, not a requirement.

### Web app

```
src/app/
├── layout.tsx               # unchanged: workspace-neutral providers
├── not-found.tsx            # the "not found" page, with a link to Home
├── (user)/                  # was (app)/; addresses do not change
│   ├── layout.tsx           # requireSessionUser(), QueryProvider, <UserShell>
│   ├── page.tsx
│   └── gear/…
├── admin/
│   ├── layout.tsx           # requireAdmin(), QueryProvider, <AdminShell>
│   └── page.tsx             # admin home
├── api/…
└── auth/…
src/features/workspaces/
└── components/
    ├── user-shell.tsx       # 'use client': nav groups and breadcrumbs of the User Workspace
    └── admin-shell.tsx      # 'use client': nav groups and breadcrumbs of the Admin Workspace
```

- `shared/components/layout/app-shell.tsx` takes the nav groups, the breadcrumbs and the account slot as props, and keeps only the frame. The gear nav and the gear breadcrumbs move to `user-shell.tsx`. This removes today's dependency of `shared/` on the User Workspace's screens.
- The shells live in `features/workspaces/`, not in `app/`, which holds routes only. They are client modules because nav items carry icon components, which cannot cross from a Server Component. The layouts import them through the feature's `admin.ts` and `user.ts`.
- `server/auth/session.ts` adds `requireAdmin()`: `requireSessionUser()`, then `notFound()` unless the role is `admin`. The admin layout calls it, and so does every admin page, because a layout does not run again on navigation. `SessionUser` gains `role`, typed from contracts.
- `AppShell` takes a `header` slot. The User Workspace layout passes the tagline header, a link to Home, for a `user`, and the workspace switcher for an administrator; the Admin Workspace layout always passes the switcher. The switcher follows the shadcn sidebar team-switcher pattern: `SidebarMenuButton` with size `lg` as the trigger of a `DropdownMenu`. Its items are `Link`s with `prefetch={false}`. A plain click navigates in a transition, whose pending state drives the header's spinner; a modified click keeps the link's own behavior.
- Each workspace layout is synchronous and checks the session in an async child under `<Suspense>`, whose fallback is the shell placeholder. Without that, the old screen would wait for the check, and the placeholder would show only for the page. `app/admin/loading.tsx` and `app/(user)/loading.tsx` cover the page area while its data loads.
- Code that only one workspace uses is exported from the feature's `admin.ts` or `user.ts`, not from a shared `index.ts`, which would put both workspaces' code in one script.

### API

- Store the role as a Better Auth user field: `user.additionalFields.role`, `type: 'string'`, `defaultValue: 'user'`, `input: false`. `input: false` is what makes sign-up and account updates ignore a sent role. The migration is generated with `pnpm auth:migrate`, like the other auth tables.
- Do not install the Better Auth admin plugin: it adds role, ban and impersonation endpoints that are out of scope and would need blocking.
- Guard admin controllers with `@Roles(['admin'])` from `@thallesp/nestjs-better-auth`. It reads `session.user.role`, so it works with the field above. Map its 403 to the contract `FORBIDDEN` code in `ApiErrorFilter`.
- Add `user:set-role` beside `auth:migrate`, as a small script on the existing pool. It updates `role` by email and prints the result.
- Do not turn on Better Auth's session cookie cache. With it, a removed role would keep working until the cache expires.

### Reuse analysis

- **Existing patterns reviewed:** the `(app)` layout and `requireSessionUser()`, `AppShell` and its sidebar header, the proxy allowlists, `@PrivateApi`, the Better Auth guard and its `@Roles` decorator, `auth.cli.ts`.
- **Chosen approach:** Extend. One shell component with per-workspace config, one session helper extended with a role check, the auth library's own role guard.
- **Reasoning:** the two workspaces differ only in navigation and access; their frame, auth and data layers are the same.
- **Duplication risk:** Low. Two short nav config files are the only parallel code.

## Acceptance criteria

| ID   | Action                                                                                                            | Observable result                                                                                                                                                                   |
| ---- | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WS1  | A new account signs up, by email or Google.                                                                       | Its role is `user`. It opens the User Workspace. `/admin` shows “not found”. The sidebar header shows the tagline, with no chevron or menu.                                         |
| WS2  | A new account signs up and sends `role: "admin"` in the request.                                                  | Its role is `user`.                                                                                                                                                                 |
| WS3  | The operator runs `user:set-role` for an account, which then reloads.                                             | The sidebar header shows “My workspace” with a chevron, its menu offers Admin, and the account can open `/admin`. It did not sign in again.                                         |
| WS4  | An administrator switches to the Admin Workspace and back, from the sidebar header, expanded and collapsed.       | Each workspace shows only its own navigation, and the sidebar header names it. A placeholder shows while it loads. The session is the same one throughout. No sign-in is asked for. |
| WS5  | A `user` calls an admin API route, through the web proxy and straight at the API.                                 | 403 `FORBIDDEN` both ways. Nothing changes.                                                                                                                                         |
| WS6  | A signed-out visitor calls an admin API route, or opens `/admin`.                                                 | 401 from the API. The address goes to sign-in.                                                                                                                                      |
| WS7  | An administrator requests another account's camera by ID.                                                         | Not found, as for any user.                                                                                                                                                         |
| WS8  | The operator sets an administrator back to `user` while they are in the Admin Workspace.                          | Their next admin API request is refused with 403. Reloading or opening an admin address shows “not found”.                                                                          |
| WS9  | A `user` and an admin open and use the User Workspace in a production build.                                      | No script, style or request that belongs only to the Admin Workspace loads, including prefetches.                                                                                   |
| WS10 | An admin opens and uses the Admin Workspace in a production build.                                                | No script or request that belongs only to User Workspace features, such as the gear lists and gear forms, loads.                                                                    |
| WS11 | A link is added to one workspace's navigation.                                                                    | No file of the other workspace's layout or shell changes.                                                                                                                           |
| WS12 | The operator sets an administrator back to `user` while an admin form has unsaved values, then the form is saved. | The app shows the “not found” page. Nothing is saved.                                                                                                                               |

## Verification

- **API tests (Vitest):** WS2, WS5 and WS6 against a real admin route; WS7 against the existing camera routes with an admin session; WS8 by changing the role between two requests of one session.
- **Web end-to-end (Playwright):** WS1, WS3, WS4, WS8 and WS12 in the browser.
- **Resource isolation (WS9, WS10):** in `next build` + `next start`, a Playwright test records every script, style and `/api/` request on each workspace's screens, and fails if one belongs only to the other workspace. A script belongs to a workspace when it holds text that only that workspace shows. The build's client manifests cannot tell: a script that both workspaces load is listed under both. Check the same pages once by hand in the browser's network panel and record the result in the pull request.
- WS11 is checked in review.

## Out of scope

Separate admin apps or deployments, dynamic roles and permissions, a role management screen, impersonation, organizations, micro-frontend architecture, separate authentication per workspace, and every admin feature itself.
