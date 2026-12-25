# `@roll-bound/web`

The Next.js web app. It uses the shared components and styles from [`@roll-bound/ui`](../../packages/ui).

## Run

From the repository root:

```bash
pnpm --filter @roll-bound/web dev
```

The app runs at [http://localhost:3000](http://localhost:3000). `pnpm dev` at the root also starts it.

| Script                         | Does                                                                                                     |
| ------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                     | Development server                                                                                       |
| `pnpm build`                   | Production build (includes type-check)                                                                   |
| `pnpm start`                   | Serve the production build                                                                               |
| `pnpm type-check`              | `tsc --noEmit`                                                                                           |
| `pnpm test:e2e`                | Playwright end-to-end tests (`e2e/`)                                                                     |
| `pnpm check:bundles`           | Builds for production and fails when a `src/server/` module reaches a browser chunk (needs `.env.local`) |
| `pnpm check:unused-components` | After a fresh `pnpm build`, fails when a route ships a client component that it does not render          |
| `pnpm check:server-markers`    | Fails when a `src/server/` module lacks `import 'server-only'` (only `env.ts` is exempt)                 |

`sideEffects` in `package.json` lists only CSS, so a bare `import` of an own module that is not CSS is dropped from production builds.

From the repo root, `pnpm check:server-boundary` builds throwaway fixtures in both apps and checks that Next.js rejects server code in a Client Component.

`pnpm test:e2e` starts its own api (port 4100) and web app (port 3100), set in `e2e/e2e.env`, so the dev servers can keep running. It needs Postgres and Mailpit first: `pnpm --filter @roll-bound/api db:up`, then `pnpm --filter @roll-bound/api auth:migrate` once. Install the browser once with `pnpm exec playwright install chromium`. Each test deletes its user through the api, and that user's mail in Mailpit (`MAILPIT_URL`, read only by the tests).

Lint and format run from the repository root.

## Structure

The app is grouped by business domain, in four layers. `features/` holds what the photographer does (screens, forms, row actions) and the data behind it. Gear code that the gear features share, such as the mount list and ownership, lives in `features/gear/common` and `features/gear/mounts`. Route files stay thin and only put features on the page.

```
apps/web/
├── e2e/                                # Playwright tests
│   ├── <feature>/                      # specs per feature with its own fixtures and page actions (auth/: auth-fixtures.ts, auth-actions.ts)
│   └── support/                        # shared by features: Mailpit client, e2e-only env
└── src/
    ├── app/                            # Next.js routes only
    │   ├── layout.tsx                  # root layout, app-wide providers and the tab icons (public/favicon-*.png)
    │   ├── (user)/                     # User Workspace: layout.tsx checks the session and renders UserShell
    │   │   ├── page.tsx                # home
    │   │   ├── gear/cameras/           # page.tsx <CameraList />, new/ <AddCameraForm />, [id]/ <CameraDetails />, [id]/edit/ <EditCameraForm />
    │   │   └── gear/lenses/            # page.tsx <LensList />, new/ <AddLensForm />, [id]/ <LensDetails />, [id]/edit/ <EditLensForm />
    │   ├── admin/                      # Admin Workspace: layout.tsx and every page call requireAdmin() ("not found" for a user); the layout renders AdminShell; mounts/ (list), mounts/new, mounts/[id]/edit
    │   ├── api/auth/[...path]/route.ts # the auth proxy (BFF): re-exports server/auth/auth-proxy.ts
    │   ├── api/[...path]/route.ts      # every other api route: re-exports server/api/api-proxy.ts, which keeps the allowlist
    │   └── auth/                       # sign-in, sign-up, forgot-password, reset-password; layout.tsx: brand panel + form
    │       └── sign-in/page.tsx        # renders <SignInForm next={…} />; a signed-in visitor goes to next
    ├── proxy.ts                        # passes the requested path to pages, for the sign-in redirect's ?next=
    ├── features/                       # user workflows
    │   ├── account/                    # the Account screen: theme, password, archive and delete
    │   ├── auth/
    │   │   ├── components/             # one *-form.tsx per page, google-sign-in-button.tsx, auth-brand-panel.tsx, sidebar-account.tsx (markup only)
    │   │   ├── hooks/                  # use-*-form.ts per form, use-google-sign-in.ts, use-session-sync.ts
    │   │   ├── schema/                 # one *-form.schema.ts per form; password.schema.ts for sign-up
    │   │   └── index.ts                # public surface: the four forms, AuthBrandPanel, SidebarAccount
    │   ├── home/                       # the User Workspace Home: roll counts by status; new sections go in components/home.tsx
    │   ├── gear/
    │   │   ├── cameras/                # the same shape as lenses/ (camera-form.tsx shared by add and edit); lib/ holds shutter-speeds.ts and camera-inventory.ts
    │   │   ├── lenses/                 # list, add, details and edit: components/ (lens-form.tsx shared by add and edit), hooks/, queries/, schema/, lib/, constants/
    │   │   ├── mounts/                 # the mount choice on the gear forms (use-mounts.ts) and the Admin Workspace's mount list, Add and Edit screens and delete dialog: components/, hooks/, queries/ (mounts.apis.ts, keys, queries, mutations), schema/, lib/ (mount-excerpt.ts), constants/, index.ts, admin.ts
    │   │   └── common/                 # shared by cameras and lenses: constants/, lib/ (gear-inventory.ts, list-view.ts, optics.ts, aperture-markings.ts, drafts), schema/ (gear-form.ts, the form rules), components/ (list controls, table, row menu, star, delete dialog, form sections), hooks/ (use-gear-list, row actions, delete)
    │   ├── workspaces/                 # components/: user-shell.tsx and admin-shell.tsx, the nav and breadcrumbs of each workspace, behind admin.ts and user.ts
    │   └── <feature>/                  # every feature has the same shape; add folders only when needed
    │       ├── components/             # pure UI: markup that calls its hook; no useForm, api calls or routing
    │       ├── hooks/                  # the logic: form state, validation, mutations, redirects (use-*.ts)
    │       ├── lib/                    # pure rules of this workflow (no React)
    │       ├── schema/                 # zod schemas; forms use <name>-form.schema.ts
    │       ├── constants/              # constants of this workflow
    │       └── index.ts
    ├── server/                         # server-only: imported from app/ only
    │   ├── api/api-proxy.ts            # relays the allowed api routes, same-origin for the browser
    │   ├── auth/                       # auth-proxy.ts, session.ts (requireSessionUser)
    │   └── env.ts                      # validates the environment
    └── shared/                         # code with no business domain
        ├── components/                 # shared components that are not shadcn/ui (shadcn goes to @roll-bound/ui): form/ (field wrappers, password input, submit button, leave guard), list/ (header, pagination, skeleton, empty and load-error states, add link, catalog Source/Status tabs), catalog/ (status badge and button, archive dialog), layout/ (app-shell.tsx: the frame, workspace-header.tsx: tagline or switcher, the loading placeholder), auth/ (sign-in-link.tsx), details-card.tsx, user-avatar.tsx
        ├── hooks/                      # use-list-message.ts (one toast at a time), use-sign-out.ts, use-catalog-status.ts (archive, restore, Undo, unconfirmed-write recovery), use-restore-focus.ts
        ├── providers/                  # query-provider.tsx (TanStack Query)
        ├── schema/                     # new-password-form.schema.ts, for reset and create password
        ├── constants/                  # app, HTTP status and request header constants
        └── lib/                        # api-client.ts (browser requests), rank-options.ts, auth/ (auth-client, next-path, leave-session), list/ (list-query, paging), catalog/ (catalog-scope.ts: the personal and admin catalog scope rules and tabs)
```

### Rules

- **Imports go one way:** `app/` → `features/` → `shared/` → `@roll-bound/ui`. Types and codes of the api come from `@roll-bound/contracts`: `features/gear/common` and `features/gear/mounts` re-export the ones the gear features need (`Mount`, `Ownership`), and hooks may use `ERROR_CODES` directly. `server/` is imported only by `app/` (pages, layouts, route handlers) and imports only `shared/`. Nothing imports from `app/`.
- **A module is closed.** Import a feature or a shared gear module only through its `index.ts` (`#/features/gear/lenses`, `#/features/gear/common`). Code that only one workspace uses has its own entry, `admin.ts` or `user.ts` (`#/features/gear/mounts/admin`, `#/features/workspaces/user`), because one shared `index.ts` puts both workspaces' code in the same script. Inside a module, import its own files with `./` or its full `#/` path.
- **Features don't import each other.** Code with no domain that two features need goes to `shared/`. Inside `features/gear/`, `lenses` and `cameras` share code through `features/gear/common` and `features/gear/mounts`, which never import the gear features themselves. Logic that combines several kinds of gear, such as matching a lens to a camera's mount, goes in the feature that needs it.
- **Pages have no logic.** No forms, requests or state in `app/`: a page lays out what features export. Route-level files Next.js needs (`layout.tsx`, `loading.tsx`, `error.tsx`) follow the same rule.
- **Components are pure UI.** A component renders and wires events to its hook; the hook in `hooks/` owns the logic (form state, the schema, api calls, redirects).
- **Constants belong to their domain.** A workflow's constants stay in its feature, a gear business value (such as ownership) goes to `features/gear/common`, and only domain-free values go to `shared/constants/`.
- **Names:** files and folders in kebab-case (`sign-in-form.tsx`, export `SignInForm`). Import with `#/`, not `../`.

`pnpm lint` checks the layer and module rules (`no-restricted-imports`, one override per layer in `.oxlintrc.json`) and import cycles (`import/no-cycle`). `server-only` in the server files also stops the build if a client component imports them. The `roll-bound/server-imports` rule (`packages/oxlint-plugin`) denies imports of `src/server/**` everywhere except the importers that `.oxlintrc.json` lists, so a new folder needs no config change; `src/server/env.ts` is limited to the server files, the Next.js and Playwright configs and `e2e/auth`.

### Adding a feature

1. Create `src/features/<feature>/` (or `src/features/<domain>/<feature>/`) with the folders it needs, and export what pages use from its `index.ts`.
2. Add the route under `src/app/` and render the exported component. Add the api paths it calls to the allowlist in `src/server/api/api-proxy.ts`.
3. Add the new folders to the `no-restricted-imports` overrides in `.oxlintrc.json`.

## Language

English and Vietnamese ([spec](../../docs/specs/spec-language.md)), with `next-intl` and no language in the address. `src/i18n/request.ts` picks the language of each request: the account's `language` (from the session), else the `roll_bound.language` cookie (set when the person chooses, for the signed-out screens), else `Accept-Language`, else English (`resolve-language.ts`). `<html lang>` follows it. The Account screen saves a choice with `PUT /api/account/language`, then refreshes the page.

Translated text lives in `src/i18n/messages/en.json` and `vi.json`, which must have the same keys (`messages.test.ts`). English is the typed source: `t('account.title')` fails type-check when English has no such key.

- **Name a translator by its namespace, not `t`:** `const translate = useTranslations('account')` (single-character names are banned). In a server component use `await getTranslations(...)`. Put each screen's text under its feature name; text shared by several features goes under `common`, the shell under `shell`.
- **Keys describe the text's role** (`password.changeFailed`), not its wording. Use ICU placeholders (`{name}`) for values, never string concatenation.
- **Errors are chosen by code, never by the server's English `message`.** `useErrorMessage()` maps an api or Better Auth error code to `errors.<CODE>` (generic `errors.unknown` otherwise, `errors.LOST` for a lost response). A hook that sets a form error writes already translated text.
- **Validation:** a zod schema message is the key of its translation, such as `'validation.passwordMin'`. `InputField` and the other `<X>Field` wrappers translate it (`useFieldMessage`). Do not use the contracts' English schema messages in a web form.
- **A value inside a schema message:** put it after a colon, `'gear.validation.apertureTooWide:1.4'`; the message reads it as `{value}`.
- **Save and refusal messages** come from `useSaveMessages()` (session ended, check the fields, not confirmed). An api field error is shown through `reasonKey(reason)`, never as the api's English text.
- **Dates and numbers:** format with `useFormatter()` (or `getFormatter()`), not a hard-coded locale. `useFormatDate()` writes a `yyyy-mm-dd` day.
- **Gear shared by cameras and lenses** (`gear.*` messages): `useGearLabels()` (ownership, condition, stop spacing), `useGearText()`, `useDescribeValue()`. A sentence that names the gear type takes `type` (`camera` or `lens`) and chooses its words with ICU `select`. Camera text is under `cameras.*` and lens text under `lenses.*`.
- **Shared UI components** (`@roll-bound/ui`) keep their built-in text in `UiMessagesProvider` (`DEFAULT_UI_MESSAGES`, English). The root layout passes the `ui` messages, so a new built-in string is added to the defaults and to `ui` in both files. Text a caller can pass as a prop is a prop.
- **Adding a screen:** add its keys to both files in the same change. People's own data and catalog data are not translated.

## Fonts

Fonts come from `@roll-bound/ui/lib/fonts` (shared with Storybook). `src/app/layout.tsx` puts `fontVariables` on `<html>`:

| Variable         | Font           | Used for                     |
| ---------------- | -------------- | ---------------------------- |
| `--font-sans`    | Geist Mono     | Body text                    |
| `--font-mono`    | JetBrains Mono | `font-mono`                  |
| `--font-heading` | Space Grotesk  | `h1`–`h6` and `font-heading` |

## UI components

Add a shadcn/ui component from the repository root:

```bash
pnpm dlx shadcn@latest add button -c apps/web
```

It is placed in `packages/ui/src/components`. Import it as `@roll-bound/ui/components/button`.

## Environment variables

Copy `.env.example` to `.env.local` and fill in every value. `src/server/env.ts` validates them, and the app stops on a missing or invalid one. All of them are server-only: `API_URL` is where the auth proxy reaches the api, `WEB_URL` is this app's public origin, `NEXT_DIST_DIR` is the Next.js build folder (`.next`; the e2e run and the bundle check use their own).

## Auth proxy

The browser never calls the api for auth. `authClient` posts to this app's own `/api/auth/*`, and `src/server/auth/auth-proxy.ts` relays the request to the api. It:

- forwards only the routes in `ALLOWED_ROUTES` (others answer 404), and only `cookie`, `content-type`, `origin`, `user-agent`, `accept-language` and `x-forwarded-for`;
- refuses a POST whose `Origin` is not `WEB_URL` (403);
- passes every `Set-Cookie` and redirect on to the browser, so the session cookie is HttpOnly and host-only on the web app;
- removes every `token` field from JSON bodies and sends `Cache-Control: private, no-store`.

It keeps no session of its own: Better Auth in the api creates, checks and revokes sessions. When the web app needs a new Better Auth route, add it to `ALLOWED_ROUTES`. `e2e/auth/auth-proxy.spec.ts` tests these rules.

## Sessions

- **Private pages** call `requireSessionUser()` from `src/server/auth/session.ts` (see `src/app/(app)/layout.tsx`): it reads the session from the api with the request's cookies, or redirects to `/auth/sign-in`. The lookup is read-only (`disableRefresh=true`), because a Server Component cannot set cookies. If the api can't be reached it throws (error page) instead of treating the visitor as signed out.
- **Renewal and other tabs:** `useSessionSync` (in `AccountCard`) runs Better Auth's `useSession` through the proxy. That request renews the cookie, and it runs again when the tab comes back into view and when another tab signs out. When the session no longer belongs to the user on the page (signed out, revoked, expired, another account), the page reloads.
- **Sign-out** revokes the session in the api, clears the cookies, then loads `/auth/sign-in` as a full page, so no in-memory data of the previous user survives.
- The TanStack Query cache (`shared/providers/query-provider.tsx`) lives in memory, and its keys do not name the user. The full page loads on sign-out and account changes drop it.
- Better Auth puts a `better-auth.message` entry in localStorage to signal other tabs. It holds an event name and a timestamp, never a credential.

### Known limits

- A tab in the background notices a **sign-in** of another account only when it comes back into view: Better Auth signals sign-out to other tabs at once, sign-in only on focus. Until then it shows the previous account's page, but every request it makes carries the new account's cookie.
- `x-forwarded-for` is trusted from the hosting proxy (a `shortcut:` in `auth-proxy.ts`), and the api is still reachable at its own URL. In production, let only the web app reach it.
