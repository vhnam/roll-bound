# AGENTS.md

Read `README.md` for the repository layout, setup, commands and git hooks. Each app has its own `AGENTS.md` with app-specific rules (`apps/web/AGENTS.md`, `apps/landing/AGENTS.md`, `apps/api/AGENTS.md`, `apps/storybook/AGENTS.md`): read it before working in that app. The rules below apply everywhere.

## Packages and scripts

- New internal packages use the `@roll-bound/` scope, and the folder name matches the part after the scope.
- Lint and format run only from the repository root, through Turbo root tasks (`//#lint`, `//#format`, …). Do not add `lint` or `format` scripts to packages.
- The type-check script is named `type-check` everywhere, not `typecheck`.
- File and folder names are kebab-case (`sign-in-form.tsx`, `alert-dialog.stories.tsx`). oxlint's `unicorn/filename-case` checks file names; folder names are up to you. Names a tool requires stay as they are (`README.md`, `AGENTS.md`, `SKILL.md`, Next.js `[...path]` and `(app)`).

## Tooling

- Use pnpm only. Do not use npm, npx or yarn (`pnpm dlx` for one-off CLIs), and do not commit another lockfile.
- oxlint and oxfmt, not ESLint or Prettier. Config is `.oxlintrc.json` and `.oxfmtrc.json` at the root; `apps/api/.oxlintrc.json` holds the api's rules. Do not add ESLint or Prettier packages, configs or editor settings. The one exception is `eslint-plugin-better-tailwindcss`, which oxlint loads through `jsPlugins` to fix legacy Tailwind classes.
- TypeScript 6, one version for the whole repo. Do not upgrade to TypeScript 7: the NestJS build uses TypeScript's JavaScript compiler API, which TypeScript 7 does not have.
- Code is TypeScript only, config files too (for example `postcss.config.ts`).

## Environment variables

- Declare each variable in the app's `env.ts` (`@t3-oss/env-core`) and in its `.env.example`. Read it from `env`, not `process.env`.
- No defaults: a missing or empty value must fail.

## Dependencies

- Exact versions only, no `^` or `~`.
- A dependency used by more than one package gets its version in `catalog:` in `pnpm-workspace.yaml`, and each package lists it as `"catalog:"`. So does a dependency that must match a catalog version exactly, such as `@vitest/browser-playwright` (matches `vitest`) or `@tailwindcss/vite` (matches `tailwindcss`). Any other dependency only one package uses stays in that package.
- Internal packages are referenced as `"workspace:*"`.
- A dependency that runs an install script must be allowed under `allowBuilds` in `pnpm-workspace.yaml`.

## Git Hooks

- Do not skip hooks with `--no-verify` unless the user asks.
- Do not run `lefthook run pre-commit --all-files`: it stages every file it touches.

## Git Commits

- Do not add a `Co-Authored-By` trailer (or any other Claude attribution) to commit messages. Write the subject and body only.
- Write each commit message to the [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/#specification) specification.

## Naming

- Do not use single-character names, including callback parameters, loop indices and destructured values. Name the thing it holds: `roll`, `stock`, `index`, `event`, not `r`, `s`, `i`, `e`. `pnpm lint` enforces it (oxlint's `eslint/id-length`, in both `.oxlintrc.json` and `apps/api/.oxlintrc.json`); `_` for an unused parameter and `z` for the zod import are allowed. Generated shadcn files in `@roll-bound/ui` follow it too: rename after `shadcn add`.
