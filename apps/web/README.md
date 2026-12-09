# `@roll-bound/web`

The Next.js web app. It uses the shared components and styles from [`@roll-bound/ui`](../../packages/ui).

## Run

From the repository root:

```bash
pnpm --filter @roll-bound/web dev
```

The app runs at [http://localhost:3000](http://localhost:3000). `pnpm dev` at the root also starts it.

| Script            | Does                                   |
| ----------------- | -------------------------------------- |
| `pnpm dev`        | Development server                     |
| `pnpm build`      | Production build (includes type-check) |
| `pnpm start`      | Serve the production build             |
| `pnpm type-check` | `tsc --noEmit`                         |
| `pnpm test:e2e`   | Playwright end-to-end tests (`e2e/`)   |

`pnpm test:e2e` starts the api and the web app when they are not already running. It needs Postgres and Mailpit first: `pnpm --filter @roll-bound/api db:up`, then `pnpm --filter @roll-bound/api auth:migrate` once. Install the browser once with `pnpm exec playwright install chromium`. Each test deletes its user through the api, and that user's mail in Mailpit (`MAILPIT_URL`, read only by the tests).

Lint and format run from the repository root.

## Structure

The app follows a feature-driven layout: code is grouped by business area (feature), not by file type. Route files stay thin and only put features on the page.

```
apps/web/
├── e2e/                                # Playwright tests
│   ├── <feature>/                      # specs per feature with its own fixtures and page actions (auth/: auth-fixtures.ts, auth-actions.ts)
│   └── support/                        # shared by features: Mailpit client, e2e-only env
└── src/
    ├── app/                            # Next.js routes only
    │   ├── layout.tsx                  # root layout and app-wide providers
    │   ├── page.tsx
    │   └── auth/                       # login, register, forgot-password, reset-password
    │       └── login/page.tsx          # renders <LoginForm />
    ├── features/
    │   ├── auth/
    │   │   ├── components/             # one *-form.tsx per page, google-sign-in-button.tsx (markup only)
    │   │   ├── hooks/                  # use-*-form.ts per form, use-google-sign-in.ts
    │   │   ├── schema/                 # one *-form.schema.ts per form
    │   │   └── index.ts                # public surface: the four forms
    │   └── <feature>/                  # every feature has the same shape; add folders only when needed
    │       ├── components/             # pure UI: markup that calls its hook; no useForm, api calls or routing
    │       ├── hooks/                  # the logic: form state, validation, api calls, redirects (use-*.ts)
    │       ├── api/                    # requests to @roll-bound/api for this feature
    │       ├── schema/                 # zod schemas; forms use <name>-form.schema.ts
    │       ├── constants/              # enums and constants of this domain
    │       └── index.ts
    └── shared/                         # code several features use, same inner folders as a feature
        ├── components/                 # shared components that are not shadcn/ui (shadcn goes to @roll-bound/ui)
        ├── hooks/
        ├── constants/
        └── lib/                        # code with no domain: env.ts, auth-client.ts
```

### Rules

- **Imports go one way:** `app/` → `features/` → `shared/` → `@roll-bound/ui`. Nothing imports from `app/`.
- **A feature is closed.** `app/` imports a feature only through its `index.ts` (`@/features/auth`), never a file inside it. Features do not import from each other. When two features need the same code, move it to `shared/`.
- **Pages have no logic.** No forms, requests or state in `app/`: a page lays out what features export. Route-level files Next.js needs (`layout.tsx`, `loading.tsx`, `error.tsx`) follow the same rule.
- **Components are pure UI.** A component renders and wires events to its hook; the hook in `hooks/` owns the logic (form state, the schema, api calls, redirects).
- **Constants belong to their domain.** Put them in the feature's `constants/`; move them to `shared/constants/` only when several features use them.
- **Names:** files and folders in kebab-case (`login-form.tsx`, export `LoginForm`). Import with `@/`, not `../`.

### Adding a feature

1. Create `src/features/<feature>/` with the folders it needs.
2. Export what pages use from `src/features/<feature>/index.ts`.
3. Add the route under `src/app/` and render the exported component.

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

Copy `.env.example` to `.env.local` and fill in every value. `src/shared/lib/env.ts` validates them, and the app stops on a missing or invalid one.
