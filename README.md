# roll-bound

A pnpm + Turborepo monorepo with a Next.js web app, a Next.js landing page, a NestJS API, the API contract they share, a shared shadcn/ui component package and a Storybook for it.

| Path                         | Package                         | What it is                              |
| ---------------------------- | ------------------------------- | --------------------------------------- |
| `apps/web`                   | `@roll-bound/web`               | Next.js app                             |
| `apps/app`                   | -                               | Flutter mobile app (needs Flutter)      |
| `apps/landing`               | `@roll-bound/landing`           | Next.js landing page                    |
| `apps/api`                   | `@roll-bound/api`               | NestJS API                              |
| `apps/storybook`             | `@roll-bound/storybook`         | Storybook for the UI components         |
| `packages/contracts`         | `@roll-bound/contracts`         | API contract: zod schemas, types, codes |
| `packages/ui`                | `@roll-bound/ui`                | shadcn/ui components, `globals.css`     |
| `packages/typescript-config` | `@roll-bound/typescript-config` | Shared `tsconfig` presets               |

## TODO

The table shows priority. Independent tickets can run in parallel. Ticket numbers belong to the named spec.

| Phase | Work                                                                | Status      | Outcome                                                                                                                                                                                            |
| ----- | ------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | [Language](docs/specs/spec-language.md) 01–06                       | DONE        | Support English and Vietnamese across accounts, gear and administration.                                                                                                                           |
| 2     | [Web Bundle Size](docs/specs/spec-web-bundle-size.md) 03–04         | DONE        | Finish camera reset (03) before MVP 07. Prefer the shared roll query cleanup (04) before MVP 03, which can start independently.                                                                    |
| 2     | [Web Bundle Size](docs/specs/spec-web-bundle-size.md) 05–08         | DONE        | Restrict server imports and check browser bundles in the web and landing apps. Only 06 depends on 05.                                                                                              |
| 3     | [MVP Release](docs/specs/spec-mvp-release.md) 01–08                 | DONE        | Deliver the starter catalog, inventory, Home, onboarding and camera creation during loading.                                                                                                       |
| 4     | [MVP Release](docs/specs/spec-mvp-release.md) 09–12                 | DONE        | Complete English and Vietnamese support for film workflows and Home.                                                                                                                               |
| 5     | [MVP Release](docs/specs/spec-mvp-release.md) 13–14                 | IN-PROGRESS | Mounts (13) and the automated release checks (14) pass. Still open before beta: production email and password recovery, publishing the privacy and support pages, and a production backup restore. |
| 6     | [Web Bundle Size](docs/specs/spec-web-bundle-size.md) 01–02         | DONE        | Check and reduce the JavaScript shipped by each route.                                                                                                                                             |
| 7     | [Web Roll Form Split](docs/specs/spec-web-roll-form-split.md) 01–04 | DONE        | Split Add and Edit after the shared query cleanup and MVP roll localization.                                                                                                                       |
| Later | [Lab Receipts](docs/specs/spec-lab-receipts.md)                     | DONE        | Track service spending separately from the MVP.                                                                                                                                                    |

Done: [Gears Management](docs/specs/spec-gears-management.md), [Workspaces and Roles](docs/specs/spec-workspaces.md), [Film Stocks](docs/specs/spec-film-stocks.md), [Film Rolls](docs/specs/spec-film-rolls.md), [Labs](docs/specs/spec-labs.md), [Mounts](docs/specs/spec-mounts.md), [Scanners](docs/specs/spec-scanners.md), [Account Management](docs/specs/spec-account-management.md), [Landing Page](docs/specs/spec-landing-page.md).

Later, with no spec yet:

- **User Management:** an admin screen for accounts. Today only the `user:set-role` command changes a role, and an administrator cannot delete their account until it is run ([decision](docs/decisions/account-management.md)). The spec must say whether the screen changes roles, and how the last administrator is protected.

## Requirements

- Node.js 26.15 or later
- pnpm 12 (the version is pinned in `package.json`)
- [gitleaks](https://github.com/gitleaks/gitleaks) and [trivy](https://github.com/aquasecurity/trivy), used by the git hooks:

  ```bash
  brew install gitleaks trivy
  ```

## Setup

```bash
pnpm install
```

This also installs the git hooks (Lefthook).

Agent skills from [skills.sh](https://skills.sh) are not committed: `skills-lock.json` lists them with their versions, and `.agents/skills/` and `.claude/skills/` are git-ignored. Restore them with:

```bash
pnpm dlx skills install --frozen-lockfile
```

Add one with `pnpm dlx skills add <package>`, then commit the updated `skills-lock.json`. The NestJS skills in `apps/api` come from `@nestjs/skills` and stay committed (see `apps/api/AGENTS.md`).

## Commands

Run from the repository root.

| Command                           | Does                               |
| --------------------------------- | ---------------------------------- |
| `pnpm dev`                        | Run the web and landing apps       |
| `pnpm build`                      | Build every app                    |
| `pnpm lint` / `pnpm lint:fix`     | Lint with oxlint (type-aware)      |
| `pnpm format` / `pnpm format:fix` | Check / fix formatting with oxfmt  |
| `pnpm spell`                      | Check spelling (en-US) with cspell |
| `pnpm type-check`                 | Type-check every package           |

API tests: `pnpm --filter @roll-bound/api test` (unit) and `pnpm --filter @roll-bound/api test:e2e`. Contract tests: `pnpm --filter @roll-bound/contracts test`.

## API contract

`@roll-bound/contracts` holds what `apps/api` and `apps/web` must agree on: the zod schemas of request and response bodies, the types inferred from them, the value lists (film formats, ownership, conditions…) and the error codes. The api validates requests with these schemas and checks its responses against them at compile time (`toResponse(): Lens`); the web uses the same types and codes.

- Put only the wire contract there: no Drizzle tables, Nest code or UI text.
- The package is built to `dist/` because the api runs compiled JavaScript (`node dist/main`). swc writes the JavaScript and adds the `.js` endings that Node needs, as the api's Nest build does, so relative imports in the source have no extension. `tsc --emitDeclarationOnly` writes the `.d.ts` files.
- `pnpm dev` and `pnpm type-check` build it first (turbo `^build`), and `pnpm dev` keeps it rebuilding (`swc --watch` for the JavaScript, `tsc --watch` for the types). The api restarts in watch mode when it is rebuilt: `nest-cli.json` copies its `dist/*.js` into `apps/api/dist/contracts-reload/`, which the Nest watcher sees. The unit tests of both apps read its source directly (a `resolve.alias` in their `vitest.config.ts`), so they don't need a build.
- Running one app's `type-check` alone needs the package built once: `pnpm --filter @roll-bound/contracts build`.

## Git hooks

- **On commit:** gitleaks checks the staged changes for secrets, then oxlint and oxfmt fix the staged files, and cspell checks their spelling.
- **On push:** type-check, the api unit tests when the push changes api files, then trivy checks `pnpm-lock.yaml` for HIGH and CRITICAL vulnerabilities that have a fix.

## Dependencies

Versions are exact (no `^` or `~`). A dependency used by more than one package, or one that must match another catalog version (such as `@vitest/browser-playwright` and `vitest`), has its version in the `catalog:` section of `pnpm-workspace.yaml`, and each package lists it as `"catalog:"`.

## UI components

Add a shadcn/ui component from the repository root:

```bash
pnpm dlx shadcn@latest add button -c apps/web
```

It is placed in `packages/ui/src/components`. Import it from the `ui` package:

```tsx
import { Button } from '@roll-bound/ui/components/button';
```
