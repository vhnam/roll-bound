# roll-bound

A pnpm + Turborepo monorepo with a Next.js web app, a Next.js landing page, a NestJS API, a shared shadcn/ui component package and a Storybook for it.

| Path                         | Package                         | What it is                                   |
| ---------------------------- | ------------------------------- | -------------------------------------------- |
| `apps/web`                   | `@roll-bound/web`               | Next.js app                                  |
| `apps/landing`               | `@roll-bound/landing`           | Next.js landing page                         |
| `apps/api`                   | `@roll-bound/api`               | NestJS API                                   |
| `apps/storybook`             | `@roll-bound/storybook`         | Storybook for the UI components              |
| `packages/ui`                | `@roll-bound/ui`                | shadcn/ui components, `globals.css`, PostCSS |
| `packages/typescript-config` | `@roll-bound/typescript-config` | Shared `tsconfig` presets                    |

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

| Command                           | Does                              |
| --------------------------------- | --------------------------------- |
| `pnpm dev`                        | Run every app in development mode |
| `pnpm build`                      | Build every app                   |
| `pnpm lint` / `pnpm lint:fix`     | Lint with oxlint (type-aware)     |
| `pnpm format` / `pnpm format:fix` | Check / fix formatting with oxfmt |
| `pnpm type-check`                 | Type-check every package          |

API tests: `pnpm --filter @roll-bound/api test` (unit) and `pnpm --filter @roll-bound/api test:e2e`.

## Git hooks

- **On commit:** gitleaks checks the staged changes for secrets, then oxlint and oxfmt fix the staged files.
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
